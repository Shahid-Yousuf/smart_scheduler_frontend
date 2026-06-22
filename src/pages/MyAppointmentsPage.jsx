import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { fetchAppointments, cancelBooking, setAppointmentStatusOptimistic } from '../features/appointments/appointmentsSlice';
import { setSlotStatusOptimistic } from '../features/slots/slotsSlice';
import { logoutUser } from '../features/auth/authSlice';
import Loader from '../components/Loader';
import Toast from '../components/Toast';
import Modal from '../components/Modal';
import Button from '../components/Button';
import './MyAppointmentsPage.css';

const MyAppointmentsPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { user } = useSelector((state) => state.auth);
  const { appointments, isLoading } = useSelector((state) => state.appointments);

  // Modal and toast state
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState(null);
  const [selectedSlotId, setSelectedSlotId] = useState(null); // to release slot state if cancelled
  const [isCancelling, setIsCancelling] = useState(false);
  
  const [toast, setToast] = useState(null); // { message, type }

  useEffect(() => {
    dispatch(fetchAppointments());
  }, [dispatch]);

  const handleCancelClick = (appointmentId, slotId) => {
    setSelectedAppointmentId(appointmentId);
    setSelectedSlotId(slotId);
    setIsCancelModalOpen(true);
  };

  const handleConfirmCancel = async () => {
    if (!selectedAppointmentId) return;
    
    setIsCancelling(true);
    setIsCancelModalOpen(false);

    // 1. Optimistic Update: Set appointment status to cancelled locally
    dispatch(setAppointmentStatusOptimistic({ appointmentId: selectedAppointmentId, status: 'cancelled' }));
    
    // Also release the slot in slots state if it exists
    if (selectedSlotId) {
      dispatch(setSlotStatusOptimistic({ slotId: selectedSlotId, status: 'available' }));
    }

    try {
      const actionResult = await dispatch(cancelBooking(selectedAppointmentId));

      if (cancelBooking.fulfilled.match(actionResult)) {
        setToast({ message: 'Appointment cancelled successfully.', type: 'success' });
      } else {
        // 2. Rollback: Revert appointment back to active and slot back to booked
        dispatch(setAppointmentStatusOptimistic({ appointmentId: selectedAppointmentId, status: 'active' }));
        if (selectedSlotId) {
          dispatch(setSlotStatusOptimistic({ slotId: selectedSlotId, status: 'booked' }));
        }

        const errMessage = actionResult.payload || 'Failed to cancel appointment.';
        setToast({ message: errMessage, type: 'error' });
      }
    } catch (err) {
      // Revert states
      dispatch(setAppointmentStatusOptimistic({ appointmentId: selectedAppointmentId, status: 'active' }));
      if (selectedSlotId) {
        dispatch(setSlotStatusOptimistic({ slotId: selectedSlotId, status: 'booked' }));
      }
      setToast({ message: 'A network error occurred. Rollback complete.', type: 'error' });
    } finally {
      setIsCancelling(false);
      setSelectedAppointmentId(null);
      setSelectedSlotId(null);
    }
  };

  const handleLogout = () => {
    dispatch(logoutUser());
    navigate('/login');
  };

  const formatDate = (dateString) => {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' };
    return new Date(dateString).toLocaleDateString('en-US', options);
  };

  return (
    <div className="dashboard-container">
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Confirmation Modal */}
      <Modal
        isOpen={isCancelModalOpen}
        title="Cancel Appointment"
        confirmText="Cancel Appointment"
        confirmVariant="danger"
        isConfirmLoading={isCancelling}
        onClose={() => setIsCancelModalOpen(false)}
        onConfirm={handleConfirmCancel}
      >
        <p>Are you sure you want to cancel this appointment?</p>
        <p style={{ marginTop: '8px', color: 'var(--status-error)' }}>
          ⚠️ Please note: Cancellations are blocked if requested within 2 hours of the start time.
        </p>
      </Modal>

      <header className="dashboard-header">
        <div className="header-logo-section">
          <h1 className="header-title">Smart Scheduler</h1>
          <span className="user-welcome">Welcome, {user?.firstName}</span>
        </div>
        <nav className="header-nav">
          <Link to="/slots" className="nav-link">
            Browse Slots
          </Link>
          <Button variant="outline" size="sm" onClick={handleLogout}>
            Log Out
          </Button>
        </nav>
      </header>

      <main className="appointments-main">
        <h2 className="page-section-title">My Scheduled Appointments</h2>

        {isLoading && appointments.length === 0 ? (
          <div className="appointments-loader-container">
            <Loader text="Loading your schedule..." />
          </div>
        ) : appointments.length === 0 ? (
          <div className="no-appointments-card">
            <div className="no-app-icon">📅</div>
            <h3>No Scheduled Appointments</h3>
            <p>You haven't booked any slots yet. Check out the available slots to secure a booking.</p>
            <Link to="/slots">
              <Button variant="primary">Browse Slots</Button>
            </Link>
          </div>
        ) : (
          <div className="appointments-list">
            {appointments.map((appointment) => {
              const isCancelled = appointment.status === 'cancelled';
              const slot = appointment.slot;

              return (
                <div
                  key={appointment._id}
                  className={`appointment-item ${isCancelled ? 'appointment-item-cancelled' : ''}`}
                >
                  <div className="app-detail-left">
                    <div className="app-calendar-icon">
                      <span className="cal-month">
                        {new Date(appointment.date).toLocaleDateString('en-US', {
                          month: 'short',
                          timeZone: 'UTC',
                        })}
                      </span>
                      <span className="cal-day">
                        {new Date(appointment.date).toLocaleDateString('en-US', {
                          day: 'numeric',
                          timeZone: 'UTC',
                        })}
                      </span>
                    </div>
                    <div className="app-time-info">
                      <h4 className="app-date-text">{formatDate(appointment.date)}</h4>
                      <p className="app-time-range">
                        {appointment.startTime} &ndash; {appointment.endTime}
                      </p>
                    </div>
                  </div>

                  <div className="app-actions-right">
                    <span className={`app-status status-${appointment.status}`}>
                      {appointment.status}
                    </span>

                    {!isCancelled && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleCancelClick(appointment._id, slot?._id || slot)}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default MyAppointmentsPage;
