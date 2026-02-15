from django import forms
from .models import VendorModel, NoteModel

class VendorForm(forms.ModelForm):
    class Meta:
        model = VendorModel
        fields = ['vendor_name', 'contact_email', 'phone']
        widgets = {
            'vendor_name': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Enter vendor name'}),
            'contact_email': forms.EmailInput(attrs={'class': 'form-control', 'placeholder': 'Enter contact email'}),
            'phone': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Enter phone number'}),
        }

NoteFormSet = forms.inlineformset_factory(
    VendorModel,
    NoteModel,
    fields=('title', 'content', 'date'),
    widgets = {
        'title': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Note title'}),
        'content': forms.Textarea(attrs={'class': 'form-control', 'rows': 3, 'placeholder': 'Note content'}),
        'date': forms.DateInput(attrs={'class': 'form-control', 'type': 'date'}),
    },
    extra=1,
    can_delete=True
)
