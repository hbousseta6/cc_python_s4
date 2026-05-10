from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import UtilisateurViewSet, VoyageViewSet, InscriptionViewSet, NotificationViewSet

router = DefaultRouter()
router.register(r'utilisateurs', UtilisateurViewSet)
router.register(r'voyages', VoyageViewSet)
router.register(r'inscriptions', InscriptionViewSet, basename='inscription')
router.register(r'notifications', NotificationViewSet, basename='notification')

urlpatterns = [
    path('', include(router.urls)),
]
