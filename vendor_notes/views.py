from django.http import JsonResponse
from django.shortcuts import render, redirect, get_object_or_404
from django.views.decorators.http import require_POST
from .models import VendorModel, NoteModel
from .forms import VendorForm, NoteFormSet

def vendor_notes_index(request, vendor_id=None):
    """
    Handles the main page display.
    - If no vendor_id is provided, it lists all vendors.
    - If a vendor_id is provided, it lists all vendors but also includes
      the notes for the selected vendor.
    """
    vendors = VendorModel.objects.order_by('vendor_name')
    selected_vendor = None
    notes = []

    if vendor_id:
        selected_vendor = get_object_or_404(VendorModel, id=vendor_id)
        notes = selected_vendor.notes.order_by('-date')

    context = {
        'vendors': vendors,
        'selected_vendor': selected_vendor,
        'notes': notes
    }
    return render(request, 'vendor_notes/index.html', context)

def vendor_form(request, vendor_id=None):
    """
    Handles both creating a new vendor (if vendor_id is None) and
    editing an existing one (if vendor_id is provided).
    """
    if vendor_id:
        # Editing an existing vendor
        vendor = get_object_or_404(VendorModel, id=vendor_id)
        page_title = f"Edit Vendor: {vendor.vendor_name}"
    else:
        # Creating a new vendor
        vendor = None
        page_title = "Create New Vendor"

    if request.method == 'POST':
        form = VendorForm(request.POST, instance=vendor)
        formset = NoteFormSet(request.POST, instance=vendor)
        if form.is_valid() and formset.is_valid():
            # Save the vendor data
            saved_vendor = form.save()
            # Associate the note formset with the vendor and save
            formset.instance = saved_vendor
            formset.save()
            # Redirect to the main page after saving
            return redirect('vendor_notes:index')
    else:
        # GET request
        form = VendorForm(instance=vendor)
        formset = NoteFormSet(instance=vendor)

    context = {
        'form': form,
        'formset': formset,
        'page_title': page_title
    }
    return render(request, 'vendor_notes/vendor_form.html', context)


@require_POST
def vendor_delete(request, vendor_id):
    """
    Handles deleting a vendor. Responds only to POST requests.
    """
    vendor = get_object_or_404(VendorModel, id=vendor_id)
    vendor.delete()
    return JsonResponse({'status': 'ok'})


@require_POST
def note_delete(request, note_id):
    """
    Handles deleting a single note. Responds only to POST requests.
    """
    note = get_object_or_404(NoteModel, id=note_id)
    note.delete()
    return JsonResponse({'status': 'ok'})

def api_get_notes(request, vendor_id):
    """
    API endpoint to fetch notes for a given vendor, sorted by date.
    Returns data in JSON format.
    """
    vendor = get_object_or_404(VendorModel, id=vendor_id)
    notes = vendor.notes.order_by('-date').values('id', 'title', 'content', 'date')
    return JsonResponse(list(notes), safe=False)

def check_vendor_name(request):
    """
    API endpoint to check if the specified vendor name already exists. , sorted by date.
    Returns data in bool.
    """
    vendor_name = request.GET.get('name', None)
    exists = VendorModel.objects.filter(vendor_name__iexact=vendor_name).exists() if vendor_name else False
    return JsonResponse({'exists': exists})