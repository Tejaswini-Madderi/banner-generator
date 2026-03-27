from django.urls import path
from . import views

# URL patterns for the generator app
urlpatterns = [
    path('generate/', views.generate_banner, name='generate_banner'),
]
