document.addEventListener('DOMContentLoaded', function() {
    // === DOM Elements ===
    const navLinks = document.querySelectorAll('.nav-link');
    const pages = document.querySelectorAll('.page');
    const pageTitle = document.getElementById('page-title');
    const darkModeToggle = document.getElementById('dark-mode-toggle');

    // Beranda
    const currentDatetimeEl = document.getElementById('current-datetime');
    const countdownDaysEl = document.getElementById('days');
    const countdownHoursEl = document.getElementById('hours');
    const countdownMinutesEl = document.getElementById('minutes');
    const countdownSecondsEl = document.getElementById('seconds');
    const nextCaseTitleEl = document.getElementById('next-case-title');
    const totalUpcomingEl = document.getElementById('total-upcoming');
    const totalCompletedEl = document.getElementById('total-completed');
    const totalHighPriorityEl = document.getElementById('total-high-priority');
    const runningTextMessage = document.getElementById('running-text-message');

    // Jadwal
    const scheduleForm = document.getElementById('schedule-form');
    const scheduleList = document.getElementById('schedule-list');
    const emptyState = document.getElementById('empty-state');
    const scheduleIdInput = document.getElementById('schedule-id');
    const submitButton = document.getElementById('submit-button');
    const cancelEditButton = document.getElementById('cancel-edit-button');
    const formTitle = document.getElementById('form-title');
    const searchInput = document.getElementById('search-input');
    const lottieEmptyState = document.getElementById('lottie-empty-state');
    const caseFileInput = document.getElementById('case-file');
    const existingFileInfo = document.getElementById('existing-file-info');
    const caseNoteInput = document.getElementById('case-note');

    // Header Actions
    const notificationBtn = document.getElementById('notification-permission-btn');
    const exportDataBtn = document.getElementById('export-data-btn');
    const importDataBtn = document.getElementById('import-data-btn');

    // Filter & Sort
    const filterStatusEl = document.getElementById('filter-status');
    const filterPriorityEl = document.getElementById('filter-priority');
    const sortByEl = document.getElementById('sort-by');
    
    let lottieAnimation;
    let countdownInterval;
    let myStatusChart = null;

    // === PAGE NAVIGATION LOGIC ===
    const switchPage = (targetId) => {
        const targetPage = document.getElementById(targetId);
        if (!targetPage) return;
        const targetLink = document.querySelector(`.nav-link[data-page="${targetId}"]`);

        navLinks.forEach(l => l.classList.remove('active'));
        if (targetLink) targetLink.classList.add('active');

        pageTitle.textContent = targetLink ? targetLink.querySelector('span').textContent : 'Beranda';
        pages.forEach(page => page.classList.toggle('active', page.id === targetId));
        
        if (targetId === 'beranda') updateDashboardStats();
        if (targetId === 'daftar-sidang') renderSchedules();
    };

    // === DATA HANDLING (SCHEDULES) ===
    const getSchedules = () => JSON.parse(localStorage.getItem('schedules')) || [];
    const saveSchedules = (schedules) => {
        localStorage.setItem('schedules', JSON.stringify(schedules));
    };

    const renderSchedules = () => {
        let schedules = getSchedules();
        const searchTerm = searchInput.value.toLowerCase();
        const filterStatus = filterStatusEl.value;
        const filterPriority = filterPriorityEl.value;
        const sortBy = sortByEl.value;

        let filteredSchedules = schedules
            .filter(s => s.title.toLowerCase().includes(searchTerm))
            .filter(s => filterStatus === 'all' || s.status === filterStatus)
            .filter(s => filterPriority === 'all' || s.priority === filterPriority);

        const priorityOrder = { 'Tinggi': 1, 'Sedang': 2, 'Rendah': 3 };
        if (sortBy === 'date-asc') {
            filteredSchedules.sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`));
        } else if (sortBy === 'date-desc') {
            filteredSchedules.sort((a, b) => new Date(`${b.date}T${b.time}`) - new Date(`${a.date}T${a.time}`));
        } else if (sortBy === 'priority') {
            filteredSchedules.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
        }
        
        scheduleList.innerHTML = '';
        emptyState.style.display = filteredSchedules.length === 0 ? 'block' : 'none';
        
        if (filteredSchedules.length === 0) {
            if (!lottieAnimation) {
                 lottieAnimation = lottie.loadAnimation({ container: lottieEmptyState, renderer: 'svg', loop: true, autoplay: true, path: 'https://assets8.lottiefiles.com/packages/lf20_tmsf9r09.json' });
            } else { lottieAnimation.play(); }
        } else { if (lottieAnimation) lottieAnimation.stop(); }
        
        filteredSchedules.forEach((schedule, index) => {
            const li = addScheduleToDOM(schedule);
            li.style.animationDelay = `${index * 0.07}s`;
        });
    };

    const addScheduleToDOM = (schedule) => {
        const li = document.createElement('li');
        li.dataset.id = schedule.id;
        if (schedule.status === 'Selesai') li.classList.add('status-selesai');

        const dateTime = new Date(`${schedule.date}T${schedule.time}`);
        const tanggal = dateTime.toLocaleDateString('id-ID', { dateStyle: 'long' });
        const waktu = dateTime.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

        const fileIconHTML = schedule.fileData 
            ? `<a href="${schedule.fileData}" download="${schedule.fileName}" class="file-attachment-icon" title="Unduh Berkas: ${schedule.fileName}"><i class='bx bxs-file-download'></i></a>` 
            : '';
        
        const noteIconHTML = schedule.note
            ? `<i class='bx bxs-note note-indicator-icon' title="${schedule.note}"></i>`
            : '';

        li.innerHTML = `
            <div class="case-title">${schedule.title} ${fileIconHTML} ${noteIconHTML}</div>
            <div class="case-date-time"><span>${tanggal}</span><span class="time">${waktu}</span></div>
            <div class="text-center"><span class="pill priority-${schedule.priority.toLowerCase()}">${schedule.priority}</span></div>
            <div class="text-center"><span class="pill status-pill status-${schedule.status.toLowerCase().replace(' ', '-')}">${schedule.status}</span></div>
            <div class="item-actions">
                <button class="edit-btn" title="Edit"><i class='bx bxs-edit'></i></button>
                <button class="delete-btn" title="Hapus"><i class='bx bxs-trash'></i></button>
            </div>`;
        scheduleList.appendChild(li);
        return li;
    };

    // === FORM LOGIC (SCHEDULES) ===
    const resetForm = () => {
        scheduleForm.reset();
        scheduleIdInput.value = '';
        caseFileInput.value = '';
        existingFileInfo.textContent = '';
        caseNoteInput.value = '';
        formTitle.innerHTML = `<i class='bx bxs-calendar-plus'></i> Formulir Jadwal Sidang`;
        submitButton.innerHTML = `<i class='bx bx-save'></i> Simpan Jadwal`;
        cancelEditButton.classList.add('hidden');
        document.getElementById('case-priority').value = 'Sedang';
        document.getElementById('case-status').value = 'Akan Datang';
    };

    const fillFormForEdit = (schedule) => {
        switchPage('tambah-jadwal');
        scheduleIdInput.value = schedule.id;
        document.getElementById('case-title').value = schedule.title;
        document.getElementById('case-date').value = schedule.date;
        document.getElementById('case-time').value = schedule.time;
        document.getElementById('case-priority').value = schedule.priority;
        document.getElementById('case-status').value = schedule.status;
        existingFileInfo.textContent = schedule.fileName ? `Berkas saat ini: ${schedule.fileName}` : '';
        caseNoteInput.value = schedule.note || '';
        formTitle.innerHTML = `<i class='bx bxs-edit'></i> Edit Jadwal`;
        submitButton.innerHTML = `<i class='bx bx-save'></i> Update Jadwal`;
        cancelEditButton.classList.remove('hidden');
    };

    // === BERANDA & DASHBOARD LOGIC ===
    const updateRunningText = () => {
        const highPrioritySchedules = getSchedules().filter(s => s.priority === 'Tinggi' && s.status === 'Akan Datang');
        runningTextMessage.textContent = highPrioritySchedules.length > 0 
            ? `PERHATIAN: Anda memiliki ${highPrioritySchedules.length} jadwal prioritas TINGGI yang akan datang.`
            : `Selamat datang di Dashboard E-Sidang. Semua jadwal Anda aman dan terorganisir.`;
    };
    
    const updateDashboardStats = () => {
        const schedules = getSchedules();
        totalUpcomingEl.textContent = schedules.filter(s => s.status === 'Akan Datang').length;
        totalCompletedEl.textContent = schedules.filter(s => s.status === 'Selesai').length;
        totalHighPriorityEl.textContent = schedules.filter(s => s.priority === 'Tinggi' && s.status !== 'Selesai').length;
        updateCountdown();
        updateRunningText();
        renderStatusChart();
    };
    
    const updateDateTime = () => { 
        currentDatetimeEl.textContent = new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }); 
    };
    
    const updateCountdown = () => {
        if (countdownInterval) clearInterval(countdownInterval);
        const nextSchedule = getSchedules()
            .filter(s => s.status === 'Akan Datang' && new Date(`${s.date}T${s.time}`) > new Date())
            .sort((a,b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`))[0];

        if (!nextSchedule) {
            nextCaseTitleEl.textContent = 'Tidak ada jadwal akan datang.';
            [countdownDaysEl, countdownHoursEl, countdownMinutesEl, countdownSecondsEl].forEach(el => { if(el) el.textContent = '00' });
            return;
        }
        nextCaseTitleEl.textContent = nextSchedule.title;
        const targetDate = new Date(`${nextSchedule.date}T${nextSchedule.time}`).getTime();
        countdownInterval = setInterval(() => {
            const distance = targetDate - new Date().getTime();
            if (distance < 0) {
                clearInterval(countdownInterval);
                updateDashboardStats();
                return;
            }
            countdownDaysEl.textContent = Math.floor(distance / (1000*60*60*24)).toString().padStart(2, '0');
            countdownHoursEl.textContent = Math.floor((distance % (1000*60*60*24))/(1000*60*60)).toString().padStart(2, '0');
            countdownMinutesEl.textContent = Math.floor((distance % (1000*60*60))/(1000*60)).toString().padStart(2, '0');
            countdownSecondsEl.textContent = Math.floor((distance % (1000*60))/1000).toString().padStart(2, '0');
        }, 1000);
    };

    const renderStatusChart = () => {
        const schedules = getSchedules();
        const ctx = document.getElementById('statusChart').getContext('2d');
        const data = {
            'Akan Datang': schedules.filter(s => s.status === 'Akan Datang').length,
            'Selesai': schedules.filter(s => s.status === 'Selesai').length,
            'Ditunda': schedules.filter(s => s.status === 'Ditunda').length,
        };
        if (myStatusChart) myStatusChart.destroy();
        myStatusChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(data),
                datasets: [{
                    label: 'Jumlah Sidang',
                    data: Object.values(data),
                    backgroundColor: ['rgba(129, 140, 248, 0.7)','rgba(52, 211, 153, 0.7)','rgba(245, 158, 11, 0.7)'],
                    borderColor: ['#818cf8','#34d399','#f59e0b'],
                    borderWidth: 1
                }]
            },
            options: { responsive: true, plugins: { legend: { position: 'top' } } }
        });
    };

    // === EVENT LISTENERS (SCHEDULES & FILTERS) ===
    scheduleForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const processAndSave = (fileData = null, fileName = null) => {
            const schedules = getSchedules();
            const scheduleId = scheduleIdInput.value;
            let scheduleData = {
                title: document.getElementById('case-title').value,
                date: document.getElementById('case-date').value,
                time: document.getElementById('case-time').value,
                priority: document.getElementById('case-priority').value,
                status: document.getElementById('case-status').value,
                note: caseNoteInput.value.trim()
            };
            if (scheduleId) {
                const index = schedules.findIndex(s => s.id == scheduleId);
                const existingSchedule = schedules[index];
                scheduleData = { ...existingSchedule, ...scheduleData };
                if (fileName) { scheduleData.fileData = fileData; scheduleData.fileName = fileName; }
                schedules[index] = scheduleData;
            } else {
                scheduleData = { ...scheduleData, id: Date.now(), fileData, fileName };
                schedules.push(scheduleData);
            }
            saveSchedules(schedules);
            resetForm();
            Swal.fire({ icon: 'success', title: 'Berhasil!', text: 'Jadwal telah berhasil disimpan.', timer: 1500, showConfirmButton: false, toast: true, position: 'top-end' });
            switchPage('daftar-sidang');
        };
        const file = caseFileInput.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => processAndSave(event.target.result, file.name);
            reader.readAsDataURL(file);
        } else { processAndSave(); }
    });

    scheduleList.addEventListener('click', (e) => {
        const li = e.target.closest('li');
        if (!li) return;
        const scheduleId = li.dataset.id;
        if (e.target.closest('.edit-btn')) {
            const scheduleToEdit = getSchedules().find(s => s.id == scheduleId);
            fillFormForEdit(scheduleToEdit);
        }
        if (e.target.closest('.delete-btn')) {
            Swal.fire({
                title: 'Anda Yakin?', text: "Jadwal yang dihapus tidak dapat dikembalikan!", icon: 'warning',
                showCancelButton: true, confirmButtonColor: '#6d5dfc', cancelButtonColor: '#d33',
                confirmButtonText: 'Ya, hapus!', cancelButtonText: 'Batal'
            }).then((result) => {
                if (result.isConfirmed) {
                    li.style.animation = 'fadeOutUp 0.5s forwards';
                    setTimeout(() => {
                        const updatedSchedules = getSchedules().filter(s => s.id != scheduleId);
                        saveSchedules(updatedSchedules);
                        renderSchedules();
                        updateDashboardStats();
                    }, 500);
                    Swal.fire({ title: 'Dihapus!', text: 'Jadwal telah berhasil dihapus.', icon: 'success', timer: 1500 });
                }
            });
        }
    });

    [searchInput, filterStatusEl, filterPriorityEl, sortByEl].forEach(el => el.addEventListener('input', renderSchedules));
    cancelEditButton.addEventListener('click', resetForm);

    // === UTILITIES & SYSTEM ===
    darkModeToggle.addEventListener('change', () => {
        document.body.classList.toggle('dark-mode');
        localStorage.setItem('theme', document.body.classList.contains('dark-mode') ? 'dark' : 'light');
        updateDashboardStats();
    });

    notificationBtn.addEventListener('click', () => {
        if (!("Notification" in window)) { Swal.fire('Error', 'Browser Anda tidak mendukung notifikasi desktop.', 'error'); }
        else if (Notification.permission === "granted") { new Notification("Tes Notifikasi", { body: "Notifikasi sudah berjalan!" }); }
        else if (Notification.permission !== "denied") {
            Notification.requestPermission().then(permission => {
                if (permission === "granted") { new Notification("Sistem Penjadwalan Sidang", { body: "Notifikasi berhasil diaktifkan." }); }
            });
        }
    });
    
    const checkSchedulesForNotifications = () => {
        if (Notification.permission !== 'granted') return;
        const now = new Date().getTime();
        getSchedules().forEach(schedule => {
            if (schedule.status !== 'Akan Datang') return;
            const scheduleTime = new Date(`${schedule.date}T${schedule.time}`).getTime();
            const timeDiffMinutes = (scheduleTime - now) / 60000;
            const notificationKey = `notified-${schedule.id}`;
            if (timeDiffMinutes > 0 && timeDiffMinutes <= 15 && !localStorage.getItem(notificationKey)) {
                new Notification(schedule.title, {
                    body: `Sidang akan dimulai dalam ${Math.ceil(timeDiffMinutes)} menit.`,
                    icon: 'https://cdn-icons-png.flaticon.com/512/1053/1053964.png'
                });
                localStorage.setItem(notificationKey, 'true');
            }
            if (timeDiffMinutes < -5) {
                localStorage.removeItem(notificationKey);
            }
        });
    };

    exportDataBtn.addEventListener('click', () => {
        const schedules = getSchedules();

        if (schedules.length === 0) {
            Swal.fire('Tidak Ada Data', 'Tidak ada data jadwal untuk diekspor.', 'info');
            return;
        }

        const wb = XLSX.utils.book_new();

        const scheduleDataForExcel = schedules.map(s => ({
            'Judul Perkara': s.title,
            'Tanggal': s.date,
            'Waktu': s.time,
            'Prioritas': s.priority,
            'Status': s.status,
            'Catatan': s.note || '',
            'Nama File Lampiran': s.fileName || 'Tidak ada'
        }));
        const wsSchedules = XLSX.utils.json_to_sheet(scheduleDataForExcel);
        XLSX.utils.book_append_sheet(wb, wsSchedules, "Jadwal Sidang");
        
        XLSX.writeFile(wb, `esidang_backup_${new Date().toISOString().split('T')[0]}.xlsx`);
        Swal.fire({ icon: 'success', title: 'Ekspor Berhasil', text: 'Data Anda telah diunduh dalam format Excel.', timer: 2000 });
    });

    importDataBtn.addEventListener('click', () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = e => {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.readAsText(file, 'UTF-8');
            reader.onload = readerEvent => {
                Swal.fire({
                    title: 'Konfirmasi Impor', text: "Ini akan menimpa semua data yang ada saat ini. Lanjutkan?", icon: 'warning',
                    showCancelButton: true, confirmButtonColor: '#6d5dfc', cancelButtonColor: '#d33',
                    confirmButtonText: 'Ya, impor!', cancelButtonText: 'Batal'
                }).then((result) => {
                    if (result.isConfirmed) {
                        try {
                            const content = JSON.parse(readerEvent.target.result);
                            if (content.schedules) {
                                saveSchedules(content.schedules);
                                localStorage.setItem('theme', content.theme || 'light');
                                Swal.fire('Berhasil!', 'Data telah berhasil diimpor.', 'success').then(() => window.location.reload());
                            } else { throw new Error('Format file JSON tidak valid (tidak ditemukan data "schedules").'); }
                        } catch (error) { Swal.fire('Error!', `Gagal mengimpor data: ${error.message}`, 'error'); }
                    }
                });
            }
        };
        input.click();
    });
    
    navLinks.forEach(link => link.addEventListener('click', (e) => { e.preventDefault(); switchPage(link.dataset.page); }));

    // === INITIAL LOAD ===
    if (localStorage.getItem('theme') === 'dark') {
        darkModeToggle.checked = true;
        document.body.classList.add('dark-mode');
    }
    updateDateTime();
    setInterval(updateDateTime, 60000);
    switchPage('beranda');
    setInterval(checkSchedulesForNotifications, 60000);
});