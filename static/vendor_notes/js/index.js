document.addEventListener('DOMContentLoaded', function() {
    const vendorList = document.getElementById('vendor-list');
    const noteList = document.getElementById('note-list');
    const editButton = document.getElementById('edit-btn');
    const deleteButton = document.getElementById('delete-btn');
    const importButton = document.getElementById('import-btn');
    const fileInput = document.getElementById('csv-file-input');
    let selectedVendorId = null;
    let selectedNoteId = null;

    // Initial state check
    const initialSelectedVendor = vendorList.querySelector('.active');
    if (initialSelectedVendor) {
        selectedVendorId = initialSelectedVendor.dataset.vendorId;
        updateActionButtons();
    }

    importButton.addEventListener('click', function() {
        // Trigger the hidden file input
        fileInput.click();
    });

    fileInput.addEventListener('change', function(event) {
        handleImport(event.target.files);
    });

    vendorList.addEventListener('click', function(event) {
        const link = event.target.closest('a.list-group-item');
        if (!link) return;

        event.preventDefault(); 

        selectedVendorId = link.dataset.vendorId;
        const vendorUrl = link.href;
        const apiUrl = `/vendor_notes/api/vendor/${selectedVendorId}/notes/`;

        
        const currentActive = vendorList.querySelector('.active');
        if (currentActive) {
            currentActive.classList.remove('active');
        }
        link.classList.add('active');
        selectedNoteId = null;

        noteList.innerHTML = '<div style="padding: 1.25rem;"><p>Loading notes...</p></div>';
        fetch(apiUrl)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json();
            })
            .then(notes => {
                renderNotes(notes);
                history.pushState({vendorId: selectedVendorId}, '', vendorUrl);
                updateActionButtons();
            })
            .catch(error => {
                console.error('Error fetching notes:', error);
                noteList.innerHTML = '<div style="padding: 1.25rem;"><p>Error loading notes.</p></div>';
            });
    });

    noteList.addEventListener('click', function(event) {
        const noteItem = event.target.closest('.list-group-item');
        if (!noteItem) return;

        const currentActive = noteList.querySelector('.active');
        if (currentActive) {
            currentActive.classList.remove('active');
        }
        noteItem.classList.add('active');
        selectedNoteId = noteItem.dataset.noteId;
        updateActionButtons();
    });

    deleteButton.addEventListener('click', function(event) {
        event.preventDefault();
        if (deleteButton.classList.contains('disabled')) return;

        let message = '';
        let deleteUrl = '';
        let isVendorDelete = false;

        if (selectedNoteId) {
            message = '確定刪除該Notes?';
            deleteUrl = `/vendor_notes/api/note/delete/${selectedNoteId}/`;
        } else if (selectedVendorId) {
            message = '確定刪除該vendor?';
            deleteUrl = `/vendor_notes/api/vendor/delete/${selectedVendorId}/`;
            isVendorDelete = true;
        } else {
            return;
        }

        if (confirm(message)) {
            const csrfToken = getCookie('csrftoken');
            fetch(deleteUrl, {
                method: 'POST',
                headers: {
                    'X-CSRFToken': csrfToken,
                    'Content-Type': 'application/json'
                },
            })
            .then(response => {
                if (response.ok) {
                    if (isVendorDelete) {
                        window.location.href = '/vendor_notes/';
                    } else {
                        // Remove the note from the UI
                        const noteElement = noteList.querySelector(`[data-note-id="${selectedNoteId}"]`);
                        if (noteElement) {
                            noteElement.remove();
                        }
                        selectedNoteId = null;
                        updateActionButtons();
                    }
                } else {
                    alert('Failed to delete.');
                }
            })
            .catch(error => {
                console.error('Error:', error);
                alert('An error occurred while deleting.');
            });
        }
    });

    async function handleImport(files) {
        if (files.length === 0) return;
        const file = files[0];

        if (!file.name.toLowerCase().endsWith('.csv')) {
            alert('請選擇一個 CSV 檔案 (Please select a CSV file)');
            fileInput.value = ''; // Reset input
            return;
        }

        try {
            const parsedData = await parseCsv(file);
            if (!parsedData || parsedData.length === 0) {
                alert('CSV 檔案為空或格式錯誤 (CSV file is empty or malformed)');
                return;
            }

            const headers = Object.keys(parsedData[0]);
            let validationError = null;

            const requiredHeaders = ['vendor_name', 'title'];
            if (!requiredHeaders.every(h => headers.includes(h))) {
                alert('無法識別的 CSV 格式。CSV 檔案必須至少包含 "vendor_name" 和 "title" 欄位。');
                return;
            }

            for (const row of parsedData) {
                if (!row.vendor_name || typeof row.vendor_name !== 'string' || row.vendor_name.trim() === '' ||
                    !row.title || typeof row.title !== 'string' || row.title.trim() === '') {
                    validationError = 'CSV 中有資料列的 "vendor_name" 或 "title" 為空或格式錯誤。';
                    break;
                }
            }

            if (validationError) {
                alert('資料驗證失敗：\n' + validationError);
                return;
            }

            const result = await Swal.fire({
                title: '選擇匯入模式 (Choose Import Mode)',
                text: "您要如何處理匯入的資料？",
                icon: 'question',
                showDenyButton: true,
                showCancelButton: true,
                confirmButtonText: '新增 (Add)',
                denyButtonText: `取代 (Replace)`,
                cancelButtonText: '取消 (Cancel)',
                confirmButtonColor: '#007bff',
                denyButtonColor: '#dc3545',
            });

            let importMode = null;

            if (result.isConfirmed) {
                importMode = 'add';
            } else if (result.isDenied) {
                const replaceResult = await Swal.fire({
                    title: '您確定嗎？ (Are you sure?)',
                    text: "「取代」將會刪除所有現有資料，此動作無法復原！",
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonColor: '#dc3545',
                    confirmButtonText: '是的，取代所有資料！ (Yes, replace all!)',
                    cancelButtonText: '取消 (Cancel)'
                });

                if (replaceResult.isConfirmed) {
                    importMode = 'replace';
                }
            }

            if (!importMode) {
                console.log('使用者取消了匯入操作。');
                return; 
            }

            await executeImport(parsedData, importMode);

        } catch (error) {
            console.error('Import failed:', error);
            alert('匯入過程中發生錯誤: ' + error.message);
        } finally {
            fileInput.value = ''; 
        }
    }

    function parseCsv(file) {
        return new Promise((resolve, reject) => {
            Papa.parse(file, {
                header: true,
                skipEmptyLines: true,
                complete: (results) => {
                    if (results.errors.length > 0) {
                        console.error("CSV Parsing errors:", results.errors);
                        reject(new Error('CSV 檔案解析失敗。'));
                    } else {
                        resolve(results.data);
                    }
                },
                error: (error) => {
                    console.error("PapaParse error:", error);
                    reject(new Error('無法讀取檔案。'));
                }
            });
        });
    }

    async function executeImport(data, mode) {
        const csrfToken = getCookie('csrftoken');
        const importUrl = '/vendor_notes/api/import_data/';

        try {
            const response = await fetch(importUrl, {
                method: 'POST',
                headers: {
                    'X-CSRFToken': csrfToken,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ mode: mode, data: data })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || '伺服器處理失敗。');
            }
            alert('匯入成功！頁面將會重新整理。');
            window.location.reload();
        } catch (error) {
            throw error;
        }
    }

    function getCookie(name) {
        let cookieValue = null;
        if (document.cookie && document.cookie !== '') {
            const cookies = document.cookie.split(';');
            for (let i = 0; i < cookies.length; i++) {
                const cookie = cookies[i].trim();
                if (cookie.substring(0, name.length + 1) === (name + '=')) {
                    cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                    break;
                }
            }
        }
        return cookieValue;
    }

    function renderNotes(notes) {
        noteList.innerHTML = ''; 
        if (notes.length > 0) {
            notes.forEach(note => {
                const noteEl = document.createElement('div');
                noteEl.className = 'list-group-item';
                noteEl.dataset.noteId = note.id;
                noteEl.innerHTML = `
                    <h5 style="margin: 0 0 0.5rem 0;">${escapeHTML(note.title)}</h5>
                    <small><strong>Date:</strong> ${escapeHTML(note.date.toString())}</small>
                    <p style="margin-top: 0.5rem;">${escapeHTML(note.content)}</p>
                `;
                noteList.appendChild(noteEl);
            });
        } else {
            noteList.innerHTML = '<div style="padding: 1.25rem;"><p>No notes found for this vendor. Add one!</p></div>';
        }
    }

    function updateActionButtons() {
        if (selectedVendorId) {
            editButton.classList.remove('disabled');
            editButton.href = `/vendor_notes/vendor/edit/${selectedVendorId}/`;
        } else {
            editButton.classList.add('disabled');
            editButton.href = '#';
        }

        if (selectedVendorId || selectedNoteId) {
            deleteButton.classList.remove('disabled');
        } else {
            deleteButton.classList.add('disabled');
        }
    }
    
    function escapeHTML(str) {
        if (str === null || str === undefined) {
            return '';
        }
        return str.toString().replace(/[&<>"']/g, function(match) {
            return {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;'
            }[match];
        });
    }
});