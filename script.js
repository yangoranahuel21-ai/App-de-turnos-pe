// CONFIGURACIÓN DE SUPABASE
const SUPABASE_URL = 'https://pigzswbrynmezkkcztdd.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_Q7uTErPh85DwHBARW7e1dQ_r9APH8Lb';

// Inicializar cliente
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Elementos del DOM
const calendarDays = document.getElementById('calendarDays');
const currentMonthYear = document.getElementById('currentMonthYear');
const prevMonthBtn = document.getElementById('prevMonth');
const nextMonthBtn = document.getElementById('nextMonth');
const timeSlotsSection = document.getElementById('timeSlotsSection');
const selectedDateText = document.getElementById('selectedDateText');
const timeSlotsGrid = document.getElementById('timeSlotsGrid');
const bookingModal = document.getElementById('bookingModal');
const closeModal = document.querySelector('.close-modal');
const bookingForm = document.getElementById('bookingForm');
const modalAppointmentInfo = document.getElementById('modalAppointmentInfo');

let currentDate = new Date();
let selectedDate = null;
let selectedSlot = null;

// Horarios de ejemplo (puedes personalizarlos)
const AVAILABLE_HOURS = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', 
    '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00'
];

// Inicialización
function init() {
    renderCalendar();
    
    prevMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });

    nextMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });

    closeModal.addEventListener('click', () => {
        bookingModal.classList.add('hidden');
    });

    bookingForm.addEventListener('submit', handleBookingSubmit);
}

function renderCalendar() {
    calendarDays.innerHTML = '';
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
        "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ];
    currentMonthYear.textContent = `${monthNames[month]} ${year}`;

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Días vacíos al inicio
    for (let i = 0; i < firstDay; i++) {
        const emptyDiv = document.createElement('div');
        emptyDiv.classList.add('day', 'other-month');
        calendarDays.appendChild(emptyDiv);
    }

    // Días del mes
    for (let day = 1; day <= daysInMonth; day++) {
        const dayDiv = document.createElement('div');
        dayDiv.classList.add('day');
        dayDiv.textContent = day;

        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const today = new Date();
        const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
        
        if (isToday) dayDiv.classList.add('today');

        dayDiv.addEventListener('click', () => selectDate(dateStr, dayDiv));
        calendarDays.appendChild(dayDiv);
    }
}

async function selectDate(dateStr, element) {
    // UI Update
    document.querySelectorAll('.day').forEach(d => d.classList.remove('selected'));
    element.classList.add('selected');
    
    selectedDate = dateStr;
    selectedDateText.textContent = dateStr;
    timeSlotsSection.classList.remove('hidden');

    renderTimeSlots(dateStr);
}

async function renderTimeSlots(date) {
    timeSlotsGrid.innerHTML = 'Cargando turnos...';
    
    let bookedSlots = [];
    
    // Obtener turnos de Supabase
    if (supabaseClient) {
        const { data, error } = await supabaseClient
            .from('turnos')
            .select('hora')
            .eq('fecha', date);
        
        if (!error && data) {
            bookedSlots = data.map(t => t.hora);
        }
    }

    timeSlotsGrid.innerHTML = '';
    
    AVAILABLE_HOURS.forEach(hour => {
        const slotDiv = document.createElement('div');
        slotDiv.classList.add('slot');
        slotDiv.textContent = hour;

        const isBooked = bookedSlots.includes(hour);
        
        if (isBooked) {
            slotDiv.classList.add('booked');
            slotDiv.title = 'No disponible';
        } else {
            slotDiv.classList.add('available');
            slotDiv.addEventListener('click', () => openBookingModal(hour));
        }

        timeSlotsGrid.appendChild(slotDiv);
    });
}

function openBookingModal(hour) {
    selectedSlot = hour;
    modalAppointmentInfo.innerHTML = `Reserva para el <strong>${selectedDate}</strong> a las <strong>${selectedSlot}hs</strong>.`;
    bookingModal.classList.remove('hidden');
}

async function handleBookingSubmit(e) {
    e.preventDefault();
    
    const name = document.getElementById('userName').value;
    const phone = document.getElementById('userPhone').value;

    if (!supabaseClient) {
        alert("Error de configuración con la base de datos.");
    } else {
        const { error } = await supabaseClient
            .from('turnos')
            .insert([
                { fecha: selectedDate, hora: selectedSlot, nombre: name, telefono: phone }
            ]);

        if (error) {
            alert("Error al guardar el turno: " + error.message);
            return;
        }
    }

    // Comprobante y WhatsApp
    const message = `¡Hola! Confirmo mi turno:%0A📅 Fecha: ${selectedDate}%0A⏰ Hora: ${selectedSlot}hs%0A👤 Nombre: ${name}%0A📱 Tel: ${phone}%0A%0A¡Muchas gracias!`;
    const whatsappNumber = "543855063555";
    const waUrl = `https://wa.me/${whatsappNumber}?text=${message}`;

    alert("¡Turno agendado con éxito! Serás redirigido a WhatsApp para enviar el comprobante.");
    
    window.open(waUrl, '_blank');
    
    // Reset
    bookingModal.classList.add('hidden');
    renderTimeSlots(selectedDate);
}

init();
