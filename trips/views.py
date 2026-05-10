# pyrefly: ignore [missing-import]
from rest_framework import viewsets, status
# pyrefly: ignore [missing-import]
from rest_framework.decorators import action, api_view, permission_classes as perm_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from django.utils import timezone
from django.db.models import Count, Sum, Q
from datetime import timedelta
from .models import Utilisateur, Voyage, Inscription, ListeAttente, Paiement, Notification
from .serializers import (
    UtilisateurSerializer, VoyageSerializer, InscriptionSerializer,
    ListeAttenteSerializer, NotificationSerializer, PaiementSerializer
)


@api_view(['GET'])
@perm_classes([AllowAny])
def stats_dashboard(request):
    """Statistiques globales pour le dashboard admin."""
    total_utilisateurs = Utilisateur.objects.count()
    total_eleves = Utilisateur.objects.filter(is_eleve=True).count()
    total_admins = Utilisateur.objects.filter(is_admin=True).count()
    voyages_actifs = Voyage.objects.filter(is_active=True).count()
    total_voyages = Voyage.objects.count()
    inscriptions_confirmees = Inscription.objects.filter(statut='CONFIRMEE').count()
    inscriptions_annulees = Inscription.objects.filter(statut='ANNULEE').count()
    en_liste_attente = ListeAttente.objects.count()

    # Places totales disponibles sur les voyages actifs
    voyages_actifs_qs = Voyage.objects.filter(is_active=True)
    places_totales = sum(v.places_max for v in voyages_actifs_qs)
    places_prises = Inscription.objects.filter(
        voyage__is_active=True, statut='CONFIRMEE'
    ).count()
    places_disponibles = places_totales - places_prises

    return Response({
        'total_utilisateurs': total_utilisateurs,
        'total_eleves': total_eleves,
        'total_admins': total_admins,
        'voyages_actifs': voyages_actifs,
        'total_voyages': total_voyages,
        'inscriptions_confirmees': inscriptions_confirmees,
        'inscriptions_annulees': inscriptions_annulees,
        'en_liste_attente': en_liste_attente,
        'places_totales': places_totales,
        'places_disponibles': places_disponibles,
    })


class UtilisateurViewSet(viewsets.ModelViewSet):
    queryset = Utilisateur.objects.all()
    serializer_class = UtilisateurSerializer
    permission_classes = [AllowAny]

    @action(detail=False, methods=['get'], permission_classes=[AllowAny])
    def me(self, request):
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[AllowAny])
    def toggle_role(self, request, pk=None):
        """Bascule le rôle d'un utilisateur entre admin et élève."""
        user = self.get_object()
        user.is_admin = not user.is_admin
        user.is_eleve = not user.is_eleve
        user.save()
        return Response(UtilisateurSerializer(user).data)


class VoyageViewSet(viewsets.ModelViewSet):
    queryset = Voyage.objects.all()
    serializer_class = VoyageSerializer
    permission_classes = [AllowAny]

    def get_permissions(self):
        return [AllowAny()]

    @action(detail=True, methods=['post'])
    def toggle_active(self, request, pk=None):
        """Active ou désactive un voyage."""
        voyage = self.get_object()
        voyage.is_active = not voyage.is_active
        voyage.save()
        return Response(VoyageSerializer(voyage).data)

    @action(detail=True, methods=['get'])
    def inscrits(self, request, pk=None):
        """Retourne la liste des inscrits à un voyage."""
        voyage = self.get_object()
        inscriptions = Inscription.objects.filter(voyage=voyage).select_related('eleve')
        data = []
        for insc in inscriptions:
            data.append({
                'id': insc.id,
                'eleve_id': insc.eleve.id,
                'eleve_username': insc.eleve.username,
                'date_inscription': insc.date_inscription,
                'statut': insc.statut,
            })
        return Response(data)

    @action(detail=True, methods=['post'])
    def s_inscrire(self, request, pk=None):
        voyage = self.get_object()
        user = request.user

        if not user.is_eleve:
            return Response({"error": "Seuls les élèves peuvent s'inscrire."}, status=status.HTTP_403_FORBIDDEN)

        # Vérifier si clôturé (3 jours avant)
        if timezone.now() > (voyage.date_sortie - timedelta(days=3)):
            return Response({"error": "Les inscriptions sont clôturées pour ce voyage."}, status=status.HTTP_400_BAD_REQUEST)

        # Vérifier si déjà inscrit
        if Inscription.objects.filter(eleve=user, voyage=voyage).exists():
            return Response({"error": "Vous êtes déjà inscrit à ce voyage."}, status=status.HTTP_400_BAD_REQUEST)

        # Vérifier les places
        inscrits = Inscription.objects.filter(voyage=voyage, statut='CONFIRMEE').count()
        if inscrits >= voyage.places_max:
            # Ajouter à la liste d'attente
            ListeAttente.objects.get_or_create(eleve=user, voyage=voyage)
            return Response({"message": "Le voyage est complet. Vous avez été ajouté à la liste d'attente."}, status=status.HTTP_201_CREATED)

        # Inscription
        Inscription.objects.create(eleve=user, voyage=voyage)
        return Response({"message": "Inscription confirmée."}, status=status.HTTP_201_CREATED)


class InscriptionViewSet(viewsets.ModelViewSet):
    serializer_class = InscriptionSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = Inscription.objects.all().select_related('eleve', 'voyage')
        # Filtrage par élève
        eleve_id = self.request.query_params.get('eleve', None)
        if eleve_id is not None:
            queryset = queryset.filter(eleve_id=eleve_id)
        # Filtrage par voyage
        voyage_id = self.request.query_params.get('voyage', None)
        if voyage_id is not None:
            queryset = queryset.filter(voyage_id=voyage_id)
        return queryset

    @action(detail=True, methods=['post'])
    def annuler(self, request, pk=None):
        inscription = self.get_object()

        inscription.statut = 'ANNULEE'
        inscription.save()

        # Logique de liste d'attente
        attente = ListeAttente.objects.filter(voyage=inscription.voyage).first()
        if attente:
            Inscription.objects.create(eleve=attente.eleve, voyage=inscription.voyage)
            Notification.objects.create(
                utilisateur=attente.eleve,
                message=f"Une place s'est libérée pour {inscription.voyage.titre}. Vous êtes maintenant inscrit !"
            )
            attente.delete()

        return Response({"message": "Inscription annulée."})


class NotificationViewSet(viewsets.ModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = Notification.objects.all()
        # Filtrage par utilisateur
        user_id = self.request.query_params.get('utilisateur', None)
        if user_id is not None:
            queryset = queryset.filter(utilisateur_id=user_id)
        return queryset

    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        """Marquer une notification comme lue."""
        notification = self.get_object()
        notification.lue = True
        notification.save()
        return Response({"message": "Notification marquée comme lue."})

    @action(detail=False, methods=['post'])
    def envoyer(self, request):
        """Envoyer une notification à un utilisateur ou à tous les élèves."""
        message = request.data.get('message', '')
        user_id = request.data.get('utilisateur_id', None)
        envoyer_a_tous = request.data.get('envoyer_a_tous', False)

        if not message:
            return Response({"error": "Le message est requis."}, status=status.HTTP_400_BAD_REQUEST)

        if envoyer_a_tous:
            eleves = Utilisateur.objects.filter(is_eleve=True)
            notifications = [
                Notification(utilisateur=eleve, message=message)
                for eleve in eleves
            ]
            Notification.objects.bulk_create(notifications)
            return Response({"message": f"Notification envoyée à {len(notifications)} élèves."})
        elif user_id:
            try:
                user = Utilisateur.objects.get(id=user_id)
                Notification.objects.create(utilisateur=user, message=message)
                return Response({"message": f"Notification envoyée à {user.username}."})
            except Utilisateur.DoesNotExist:
                return Response({"error": "Utilisateur introuvable."}, status=status.HTTP_404_NOT_FOUND)
        else:
            return Response({"error": "Spécifiez un utilisateur ou envoyez à tous."}, status=status.HTTP_400_BAD_REQUEST)


class ListeAttenteViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ListeAttenteSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = ListeAttente.objects.all().select_related('eleve', 'voyage')
        voyage_id = self.request.query_params.get('voyage', None)
        if voyage_id is not None:
            queryset = queryset.filter(voyage_id=voyage_id)
        return queryset
