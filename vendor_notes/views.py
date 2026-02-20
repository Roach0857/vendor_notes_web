import datetime
import json
import openpyxl
from io import BytesIO
from django.db import transaction
from django.http import JsonResponse, HttpResponse
from django.shortcuts import render, redirect, get_object_or_404
from django.views.decorators.http import require_POST, require_GET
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
        vendor = get_object_or_404(VendorModel, id=vendor_id)
        page_title = f"Edit Vendor: {vendor.vendor_name}"
    else:
        vendor = None
        page_title = "Create New Vendor"

    if request.method == 'POST':
        form = VendorForm(request.POST, instance=vendor)
        formset = NoteFormSet(request.POST, instance=vendor)
        if form.is_valid() and formset.is_valid():
            saved_vendor = form.save()
            formset.instance = saved_vendor
            formset.save()
            return redirect('vendor_notes:index')
    else:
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

@require_GET
def export_excel(request):
    """
    需求 2: 產生一個包含廠商和筆記資料的 Excel 檔案並提供下載。
    """
    workbook = openpyxl.Workbook()

    vendor_sheet = workbook.active
    vendor_sheet.title = 'Vendors'

    vendor_headers = ['vendor_name', 'contact_email', 'phone']
    vendor_sheet.append(vendor_headers)

    vendors = VendorModel.objects.all()
    for vendor in vendors:
        vendor_sheet.append([
            vendor.vendor_name,
            vendor.contact_email,
            vendor.phone
        ])

    note_sheet = workbook.create_sheet(title='Notes')

    note_headers = ['vendor_name', 'title', 'content', 'date']
    note_sheet.append(note_headers)

    notes = NoteModel.objects.select_related('vendor').all()
    for note in notes:
        note_sheet.append([
            note.vendor.vendor_name,
            note.title,
            note.content,
            note.date.strftime('%Y-%m-%d') if note.date else ''
        ])

    buffer = BytesIO()
    workbook.save(buffer)
    buffer.seek(0)

    response = HttpResponse(
        buffer,
        content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )

    filename = f"vendor_notes_{datetime.date.today().strftime('%Y-%m-%d')}.xlsx"
    response['Content-Disposition'] = f'attachment; filename="{filename}"'

    return response


@require_POST
@transaction.atomic  
def import_data(request):
    """
    需求 3: 從前端傳來的 JSON 資料匯入廠商和筆記。
    現在處理單一的合併 CSV 檔案。
    """
    try:
        payload = json.loads(request.body)
        import_mode = payload.get('mode')    
        data = payload.get('data', [])

        if not all([import_mode, data]):
            return JsonResponse({'error': '請求中缺少 mode 或 data。'}, status=400)

        if import_mode == 'replace':
            VendorModel.objects.all().delete()

        for row in data:
            vendor_name = row.get('vendor_name', '').strip()
            title = row.get('title', '').strip()

            if not vendor_name or not title:
                continue

            vendor, created = VendorModel.objects.update_or_create(
                vendor_name=vendor_name,
                defaults={
                    'contact_email': row.get('contact_email', ''),
                    'phone': row.get('phone', '')
                }
            )

            note_date = None
            date_str = row.get('date')
            if date_str:
                try:
                    note_date = datetime.datetime.strptime(date_str, '%Y-%m-%d').date()
                except (ValueError, TypeError):
                    pass 

            NoteModel.objects.create(
                vendor=vendor,
                title=title,
                content=row.get('content', ''),
                date=note_date
            )

        return JsonResponse({'status': 'success', 'message': '匯入成功！'})

    except json.JSONDecodeError:
        return JsonResponse({'error': '無效的 JSON 格式。'}, status=400)
    except Exception as e:
        return JsonResponse({'error': f'處理過程中發生預期外的錯誤: {str(e)}'}, status=500)
