# pyrefly: ignore [missing-import]
from rest_framework import viewsets, status
# pyrefly: ignore [missing-import]
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from django.utils import timezone
from datetime import timedelta
from .models import Utilisateur, Voyage, Inscription, ListeAttente, Notification
from .serializers import (
    UtilisateurSerializer, VoyageSerializer, InscriptionSerializer,
    ListeAttenteSerializer, NotificationSerializer
)

class UtilisateurViewSet(viewsets.ModelViewSet):
    queryset = Utilisateur.objects.all()
    serializer_class = UtilisateurSerializer
    permission_classes = [AllowAny]

    @action(detail=False, methods=['get'], permission_classes=[AllowAny])
    def me(self, request):
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)

class VoyageViewSet(viewsets.ModelViewSet):
    queryset = Voyage.objects.all()
    serializer_class = VoyageSerializer
    permission_classes = [AllowAny]

    def get_permissions(self):
        return [AllowAny()]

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
        if self.request.user.is_admin:
            return Inscription.objects.all()
        return Inscription.objects.filter(eleve=self.request.user)

    @action(detail=True, methods=['post'])
    def annuler(self, request, pk=None):
        inscription = self.get_object()
        if inscription.eleve != request.user and not request.user.is_admin:
            return Response({"error": "Non autorisé"}, status=status.HTTP_403_FORBIDDEN)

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

class NotificationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        return Notification.objects.filter(utilisateur=self.request.user)
