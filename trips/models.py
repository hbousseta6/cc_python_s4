from django.db import models
from django.contrib.auth.models import AbstractUser

class Utilisateur(AbstractUser):
    is_eleve = models.BooleanField(default=False)
    is_admin = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.username} - {'Admin' if self.is_admin else 'Eleve'}"

class Voyage(models.Model):
    titre = models.CharField(max_length=200)
    lieu = models.CharField(max_length=200)
    description = models.TextField()
    date_sortie = models.DateTimeField()
    places_max = models.PositiveIntegerField()
    tarif = models.DecimalField(max_digits=10, decimal_places=2)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.titre} ({self.date_sortie.strftime('%d/%m/%Y')})"

class Inscription(models.Model):
    STATUT_CHOICES = [
        ('CONFIRMEE', 'Confirmée'),
        ('ANNULEE', 'Annulée'),
    ]
    eleve = models.ForeignKey(Utilisateur, on_delete=models.CASCADE, related_name='inscriptions')
    voyage = models.ForeignKey(Voyage, on_delete=models.CASCADE, related_name='inscriptions')
    date_inscription = models.DateTimeField(auto_now_add=True)
    statut = models.CharField(max_length=20, choices=STATUT_CHOICES, default='CONFIRMEE')

    class Meta:
        unique_together = ('eleve', 'voyage')

    def __str__(self):
        return f"Inscription de {self.eleve.username} à {self.voyage.titre}"

class ListeAttente(models.Model):
    eleve = models.ForeignKey(Utilisateur, on_delete=models.CASCADE, related_name='liste_attente')
    voyage = models.ForeignKey(Voyage, on_delete=models.CASCADE, related_name='liste_attente')
    date_ajout = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('eleve', 'voyage')
        ordering = ['date_ajout']

    def __str__(self):
        return f"{self.eleve.username} en attente pour {self.voyage.titre}"

class Paiement(models.Model):
    STATUT_CHOICES = [
        ('EN_ATTENTE', 'En attente'),
        ('COMPLETE', 'Complété'),
        ('ECHOUE', 'Échoué'),
    ]
    inscription = models.OneToOneField(Inscription, on_delete=models.CASCADE, related_name='paiement')
    montant = models.DecimalField(max_digits=10, decimal_places=2)
    statut = models.CharField(max_length=20, choices=STATUT_CHOICES, default='EN_ATTENTE')
    date_paiement = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Paiement {self.statut} - {self.montant}€"

class Notification(models.Model):
    utilisateur = models.ForeignKey(Utilisateur, on_delete=models.CASCADE, related_name='notifications')
    message = models.TextField()
    lue = models.BooleanField(default=False)
    date_creation = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-date_creation']

    def __str__(self):
        return f"Notif: {self.message[:20]}..."
