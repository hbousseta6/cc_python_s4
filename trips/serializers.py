from rest_framework import serializers
from .models import Utilisateur, Voyage, Inscription, ListeAttente, Paiement, Notification


class UtilisateurSerializer(serializers.ModelSerializer):
    class Meta:
        model = Utilisateur
        fields = ['id', 'username', 'email', 'password', 'is_eleve', 'is_admin']
        extra_kwargs = {'password': {'write_only': True, 'required': False}}

    def create(self, validated_data):
        password = validated_data.pop('password', None)
        user = Utilisateur(**validated_data)
        if password:
            user.set_password(password)
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance


class VoyageSerializer(serializers.ModelSerializer):
    places_restantes = serializers.SerializerMethodField()
    nb_inscrits = serializers.SerializerMethodField()

    class Meta:
        model = Voyage
        fields = '__all__'

    def get_places_restantes(self, obj):
        inscrits = obj.inscriptions.filter(statut='CONFIRMEE').count()
        return max(0, obj.places_max - inscrits)

    def get_nb_inscrits(self, obj):
        return obj.inscriptions.filter(statut='CONFIRMEE').count()


class InscriptionSerializer(serializers.ModelSerializer):
    eleve_details = UtilisateurSerializer(source='eleve', read_only=True)
    voyage_details = VoyageSerializer(source='voyage', read_only=True)

    class Meta:
        model = Inscription
        fields = '__all__'


class ListeAttenteSerializer(serializers.ModelSerializer):
    eleve_details = UtilisateurSerializer(source='eleve', read_only=True)
    voyage_details = VoyageSerializer(source='voyage', read_only=True)

    class Meta:
        model = ListeAttente
        fields = '__all__'


class PaiementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Paiement
        fields = '__all__'


class NotificationSerializer(serializers.ModelSerializer):
    utilisateur_details = UtilisateurSerializer(source='utilisateur', read_only=True)

    class Meta:
        model = Notification
        fields = '__all__'
