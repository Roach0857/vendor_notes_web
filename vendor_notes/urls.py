from django.urls import path
from . import views
app_name = "vendor_notes"

urlpatterns = [
    # Main page view
    path("", views.vendor_notes_index, name="index"),

    # View for a selected vendor's notes (server-rendered)
    path("vendor/<uuid:vendor_id>/", views.vendor_notes_index, name="vendor_detail"),

    # API endpoint to get notes for a vendor (for JS fetch)
    path("api/vendor/<uuid:vendor_id>/notes/", views.api_get_notes, name="api_get_notes"),

    # --- Actions and Forms ---
    # Form for creating a new vendor
    path("vendor/create/", views.vendor_form, name="vendor_create"),

    # Form for editing an existing vendor
    path("vendor/edit/<uuid:vendor_id>/", views.vendor_form, name="vendor_edit"),

    # Action to delete a vendor
    path("api/vendor/delete/<uuid:vendor_id>/", views.vendor_delete, name="vendor_delete"),

    # Action to delete a note
    path("api/note/delete/<int:note_id>/", views.note_delete, name="note_delete"),
    
    # Check if the specified vendor name already exists
    path('api/check_vendor_name/', views.check_vendor_name, name='check_vendor_name'),
    
    path('api/export_excel/', views.export_excel, name='export_excel'),
    path('api/import_data/', views.import_data, name='import_data'),
]
