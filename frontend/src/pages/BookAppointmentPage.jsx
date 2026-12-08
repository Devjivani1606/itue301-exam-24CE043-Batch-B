import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

function getTodayISO() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  // Controlled form inputs (Task 1)
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayISO);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookedAppointmentNo, setBookedAppointmentNo] = useState('');

  useEffect(() => {
    let ignore = false;

    async function fetchDoctors() {
      setLoadingDoctors(true);
      setDoctorsError('');
      try {
        const res = await apiRequest('/doctors');
        if (!ignore) {
          const list = res.data || [];
          setDoctors(list);
          const firstAvailable = list.find((d) => d.isAvailable) || list[0];
          if (firstAvailable) {
            setDoctorId(firstAvailable._id);
          }
        }
      } catch (err) {
        if (!ignore) {
          setDoctorsError(err.message || 'Failed to load doctors list.');
        }
      } finally {
        if (!ignore) {
          setLoadingDoctors(false);
        }
      }
    }

    fetchDoctors();
    return () => {
      ignore = true;
    };
  }, []);

  // Derive payable fee during render — NOT stored in a separate state variable (Task 1)
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setBookedAppointmentNo('');
    setSubmitting(true);

    try {
      const res = await apiRequest('/appointments', {
        method: 'POST',
        token,
        body: {
          doctorId,
          date,
          timeSlot,
          visitType,
        },
      });
      setBookedAppointmentNo(res.data?.appointmentNo || 'Confirmed');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setSubmitError(err.message || 'Unable to book appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Book an Appointment</h1>
        <p className="muted">
          Choose a specialist, date, time slot, and visit mode. Video visits receive a 20% discount.
        </p>
      </div>

      <div className="card form-card">
        {loadingDoctors ? (
          <div className="loading-box">Loading available doctors…</div>
        ) : doctorsError ? (
          <div className="alert alert-error">{doctorsError}</div>
        ) : (
          <form onSubmit={handleSubmit} className="form">
            {submitError && <div className="alert alert-error">{submitError}</div>}

            {bookedAppointmentNo && (
              <div className="alert alert-success">
                Appointment booked successfully! Your Appointment No is{' '}
                <strong>{bookedAppointmentNo}</strong>.
              </div>
            )}

            <div className="form-group">
              <label htmlFor="doctor">Doctor</label>
              <select
                id="doctor"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                required
              >
                <option value="">-- Select a Doctor --</option>
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                    {!doc.isAvailable ? ' [Unavailable]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="date">Date</label>
                <input
                  id="date"
                  type="date"
                  value={date}
                  min={getTodayISO()}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="timeSlot">Time Slot</label>
                <select
                  id="timeSlot"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  required
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="visitType">Visit Type</label>
              <select
                id="visitType"
                value={visitType}
                onChange={(e) => setVisitType(e.target.value)}
                required
              >
                <option value="in-person">In-Person Visit (100% fee)</option>
                <option value="video">Video Consultation (80% fee — 20% off)</option>
              </select>
            </div>

            <div className="fee-banner">
              <span>Payable fee: ₹{payableFee}</span>
              {selectedDoctor && visitType === 'video' && (
                <small className="muted">
                  (20% video discount applied on ₹{selectedDoctor.consultationFee})
                </small>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={submitting || !doctorId}
            >
              {submitting ? 'Booking appointment…' : 'Confirm Booking'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
