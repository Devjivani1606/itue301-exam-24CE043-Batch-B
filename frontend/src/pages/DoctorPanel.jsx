import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

const NEXT_STATUS_MAP = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

export default function DoctorPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadDoctorTools() {
      setLoading(true);
      try {
        const [docRes, apptRes] = await Promise.all([
          apiRequest('/doctors'),
          apiRequest('/appointments', { token }),
        ]);
        if (!ignore) {
          setDoctors(docRes.data || []);
          setAppointments(apptRes.data || []);
        }
      } catch (err) {
        if (ignore) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setFeedback(err.message || 'Unable to load doctor panel data.');
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadDoctorTools();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  const handleToggleAvailability = async (doctorId) => {
    setFeedback('');
    try {
      const res = await apiRequest(`/doctors/${doctorId}`, {
        method: 'PATCH',
        token,
      });
      const updated = res.data;
      setDoctors((prev) =>
        prev.map((d) => (d._id === updated._id ? updated : d))
      );
      setFeedback(res.message);
    } catch (err) {
      setFeedback(err.message || 'Failed to update availability.');
    }
  };

  const handleAdvanceStatus = async (appt) => {
    const nextStatus = NEXT_STATUS_MAP[appt.status];
    if (!nextStatus) return;

    setFeedback('');
    try {
      const res = await apiRequest(`/appointments/${appt._id}/status`, {
        method: 'PATCH',
        token,
        body: { status: nextStatus },
      });
      const updated = res.data;
      setAppointments((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      setFeedback(`Appointment ${updated.appointmentNo} moved to ${updated.status}.`);
    } catch (err) {
      setFeedback(err.message || 'Failed to update appointment status.');
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Doctor Panel</h1>
        <p className="muted">
          Lazy-loaded clinician workspace for managing doctor availability and advancing patient visit statuses.
        </p>
      </div>

      {feedback && <div className="alert alert-info">{feedback}</div>}

      {loading ? (
        <div className="loading-box">Loading clinic schedule…</div>
      ) : (
        <div className="doctor-panel-grid">
          <div className="card">
            <h2>Doctor Availability (Cache-Invalidating)</h2>
            <p className="muted small-text">
              Toggling availability calls <code>PATCH /api/v1/doctors/:id</code> and invalidates the server cache.
            </p>
            <div className="list-stack">
              {doctors.map((doc) => (
                <div key={doc._id} className="doctor-row">
                  <div>
                    <strong>{doc.name}</strong>
                    <div className="muted small-text">
                      {doc.specialization} · ₹{doc.consultationFee}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${doc.isAvailable ? 'btn-outline' : 'btn-primary'}`}
                    onClick={() => handleToggleAvailability(doc._id)}
                  >
                    {doc.isAvailable ? 'Mark Unavailable' : 'Mark Available'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h2>Patient Visit Status Progression</h2>
            <p className="muted small-text">
              Move visits forward: booked → checked-in → in-consultation → completed.
            </p>
            {appointments.length === 0 ? (
              <p className="muted">No appointments in the queue yet.</p>
            ) : (
              <div className="list-stack">
                {appointments.map((appt) => {
                  const nextStatus = NEXT_STATUS_MAP[appt.status];
                  return (
                    <div key={appt._id} className="doctor-row">
                      <div>
                        <strong>{appt.appointmentNo}</strong> · {appt.patientId?.name || 'Patient'}
                        <div className="muted small-text">
                          {appt.doctorId?.name} · {appt.timeSlot} · Status:{' '}
                          <strong>{appt.status}</strong>
                        </div>
                      </div>
                      {nextStatus ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleAdvanceStatus(appt)}
                        >
                          Move to {nextStatus}
                        </button>
                      ) : (
                        <span className="muted small-text">Finalized</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
