from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    UtilisateurViewSet, VoyageViewSet, InscriptionViewSet,
    NotificationViewSet, ListeAttenteViewSet, stats_dashboard
)

router = DefaultRouter()
router.register(r'utilisateurs', UtilisateurViewSet)
router.register(r'voyages', VoyageViewSet)
router.register(r'inscriptions', InscriptionViewSet, basename='inscription')
router.register(r'notifications', NotificationViewSet, basename='notification')
router.register(r'liste-attente', ListeAttenteViewSet, basename='liste-attente')

urlpatterns = [
    path('stats/', stats_dashboard, name='stats-dashboard'),
    path('', include(router.urls)),
]
