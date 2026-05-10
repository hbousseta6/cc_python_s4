from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import Utilisateur, Voyage, Inscription, ListeAttente, Paiement, Notification

class CustomUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (
        ('Rôles Voyage Scolaire', {'fields': ('is_eleve', 'is_admin')}),
    )

admin.site.register(Utilisateur, CustomUserAdmin)
admin.site.register(Voyage)
admin.site.register(Inscription)
admin.site.register(ListeAttente)
admin.site.register(Paiement)
admin.site.register(Notification)
