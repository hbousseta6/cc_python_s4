from rest_framework import serializers
from .models import Utilisateur, Voyage, Inscription, ListeAttente, Paiement, Notification

class UtilisateurSerializer(serializers.ModelSerializer):
    class Meta:
        model = Utilisateur
        fields = ['id', 'username', 'email', 'is_eleve', 'is_admin']
        extra_kwargs = {'password': {'write_only': True}}

    def create(self, validated_data):
        user = Utilisateur.objects.create_user(**validated_data)
        return user

class VoyageSerializer(serializers.ModelSerializer):
    places_restantes = serializers.SerializerMethodField()

    class Meta:
        model = Voyage
        fields = '__all__'

    def get_places_restantes(self, obj):
        inscrits = obj.inscriptions.filter(statut='CONFIRMEE').count()
        return max(0, obj.places_max - inscrits)

class InscriptionSerializer(serializers.ModelSerializer):
    eleve_details = UtilisateurSerializer(source='eleve', read_only=True)
    voyage_details = VoyageSerializer(source='voyage', read_only=True)

    class Meta:
        model = Inscription
        fields = '__all__'

class ListeAttenteSerializer(serializers.ModelSerializer):
    class Meta:
        model = ListeAttente
        fields = '__all__'

class PaiementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Paiement
        fields = '__all__'

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = '__all__'
