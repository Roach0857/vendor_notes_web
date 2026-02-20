document.addEventListener('DOMContentLoaded', function() {
    const notesContainer = document.getElementById('notes-container');
    const addNoteBtn = document.getElementById('add-note');
    const totalFormsInput = document.querySelector('input[name$="-TOTAL_FORMS"]');
    const form = document.getElementById('vendor-form');
    const emptyFormTemplate = document.getElementById('empty-form-template').innerHTML;

    // 從 form 的 data-* 屬性獲取頁面模式和 API URL
    const pageMode = form.dataset.pageMode;
    const checkNameUrl = form.dataset.checkNameUrl;

    addNoteBtn.addEventListener('click', function() {
        if (!totalFormsInput) {
            console.error('找不到 Formset 的 TOTAL_FORMS 管理欄位！');
            alert('發生錯誤，無法新增 Note。');
            return;
        }
        const formNum = parseInt(totalFormsInput.value);
        const newFormHtml = emptyFormTemplate.replace(/__prefix__/g, formNum);
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = newFormHtml.trim();
        const newNoteDiv = tempDiv.firstElementChild; 

        notesContainer.insertBefore(newNoteDiv, notesContainer.firstChild);
        totalFormsInput.value = formNum + 1;
    });

    notesContainer.addEventListener('click', function(e) {
        if (!e.target.classList.contains('delete-note')) return;
        
        const noteForm = e.target.closest('.note-form');
        const deleteInput = noteForm.querySelector('input[type="checkbox"][name$="-DELETE"]');
        
        if (deleteInput) {
            deleteInput.checked = true;
        }
        noteForm.style.display = 'none';
    });

    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        let allFilled = true;
        const vendorInputs = form.querySelectorAll('fieldset input[type="text"], fieldset input[type="email"], fieldset input[type="url"]');
        for (const input of vendorInputs) {
            if (input.value.trim() === '') {
                allFilled = false;
                break;
            }
        }
        if (allFilled) {
            const noteForms = notesContainer.querySelectorAll('.note-form');
            for (const noteForm of noteForms) {
                if (noteForm.style.display !== 'none') {
                    const noteTitle = noteForm.querySelector('input[name$="-title"]');
                    const noteContent = noteForm.querySelector('textarea[name$="-content"]');
                    if ((noteTitle && noteTitle.value.trim() === '') || (noteContent && noteContent.value.trim() === '')) {
                        allFilled = false;
                        break;
                    }
                }
            }
        }
        if (!allFilled) {
            alert('資料不得為空白 (Data cannot be empty)');
            return; 
        }

        const vendorNameInput = document.getElementById('id_vendor_name');
        if (vendorNameInput && pageMode === 'create') {
            const vendorName = vendorNameInput.value.trim();
            if (vendorName !== '') {
                try {
                    const response = await fetch(`${checkNameUrl}?name=${encodeURIComponent(vendorName)}`);
                    if (!response.ok) throw new Error('Network response was not ok.');
                    const data = await response.json();
                    if (data.exists) {
                        alert('該Vendor名稱已存在 (This vendor name already exists)');
                        return; 
                    }
                } catch (error) {
                    console.error('Error checking vendor name:', error);
                    alert('無法驗證廠商名稱，請稍後再試。(Could not verify vendor name, please try again later.)');
                    return; 
                }
            }
        }

        form.submit();
    });
});