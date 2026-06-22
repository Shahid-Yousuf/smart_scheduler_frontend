import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { fetchSlots, setSlotStatusOptimistic } from '../features/slots/slotsSlice';
import { bookSlot } from '../features/appointments/appointmentsSlice';
import { logoutUser } from '../features/auth/authSlice';
import SlotCard from '../components/SlotCard';
import Loader from '../components/Loader';
import Toast from '../components/Toast';
import Button from '../components/Button';
import './SlotsPage.css';

const SlotsPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Redux state selectors
  const { user } = useSelector((state) => state.auth);
  const { slots, totalPages, page, isLoading: isSlotsLoading } = useSelector((state) => state.slots);
  const { isLoading: isBookingLoading } = useSelector((state) => state.appointments);

  // Local state for filters and notifications
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState('available'); // default to showing available slots
  const [activeBookingId, setActiveBookingId] = useState(null); // track specific slot being booked
  
  const [toast, setToast] = useState(null); // { message, type }

  // Initial load
  useEffect(() => {
    dispatch(fetchSlots({ page: 1, limit: 12, status }));
  }, [dispatch]);

  const loadSlots = (pageNumber) => {
    dispatch(
      fetchSlots({
        page: pageNumber,
        limit: 12,
        startDate,
        endDate,
        status,
      })
    );
  };

  const handleApplyFilters = (e) => {
    e.preventDefault();
    loadSlots(1);
  };

  const handleClearFilters = () => {
    setStartDate('');
    setEndDate('');
    setStatus('available');
    dispatch(fetchSlots({ page: 1, limit: 12, status: 'available' }));
  };

  const handleBookSlot = async (slotId) => {
    // 1. Optimistic Update: Mark slot as booked locally before API request
    dispatch(setSlotStatusOptimistic({ slotId, status: 'booked' }));
    setActiveBookingId(slotId);

    try {
      // 2. Fire backend book request
      const actionResult = await dispatch(bookSlot(slotId));

      if (bookSlot.fulfilled.match(actionResult)) {
        setToast({ message: 'Appointment booked successfully!', type: 'success' });
      } else {
        // 3. Rollback: If booking rejected, revert slot status back to available
        dispatch(setSlotStatusOptimistic({ slotId, status: 'available' }));

        const errMessage = actionResult.payload || 'Failed to book slot.';
        
        // Customize conflict errors for race condition safety
        if (errMessage.includes('already booked') || errMessage.includes('double-booking')) {
          setToast({
            message: 'Sorry! This slot was just taken by another user. Reverting state...',
            type: 'error',
          });
        } else if (errMessage.includes('calendar day')) {
          setToast({
            message: 'You have already booked an appointment for this calendar day. Only 1 booking per day allowed.',
            type: 'warning',
          });
        } else if (errMessage.includes('overlapping')) {
          setToast({
            message: 'Booking conflict: You have an overlapping appointment scheduled for this time range.',
            type: 'warning',
          });
        } else {
          setToast({ message: errMessage, type: 'error' });
        }
      }
    } catch (err) {
      // General networking issues fallback rollback
      dispatch(setSlotStatusOptimistic({ slotId, status: 'available' }));
      setToast({ message: 'A connection error occurred. Please try again.', type: 'error' });
    } finally {
      setActiveBookingId(null);
    }
  };

  const handleLogout = () => {
    dispatch(logoutUser());
    navigate('/login');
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

      {/* Header bar */}
      <header className="dashboard-header">
        <div className="header-logo-section">
          <h1 className="header-title">Smart Scheduler</h1>
          <span className="user-welcome">Welcome, {user?.firstName}</span>
        </div>
        <nav className="header-nav">
          <Link to="/appointments" className="nav-link">
            My Appointments
          </Link>
          <Button variant="outline" size="sm" onClick={handleLogout}>
            Log Out
          </Button>
        </nav>
      </header>

      {/* Main Content split into filters and grid */}
      <main className="dashboard-main">
        <section className="filters-card">
          <h3 className="section-title">Filter Slots</h3>
          <form className="filters-form" onSubmit={handleApplyFilters}>
            <div className="filter-group">
              <label>Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            
            <div className="filter-group">
              <label>End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label>Availability</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="available">Available Only</option>
                <option value="booked">Booked Only</option>
              </select>
            </div>

            <div className="filters-actions">
              <Button type="submit" variant="primary" size="sm">
                Apply
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={handleClearFilters}>
                Clear
              </Button>
            </div>
          </form>
        </section>

        <section className="slots-section">
          <h2 className="section-title">Available Appointments</h2>

          {isSlotsLoading ? (
            <div className="slots-loader-container">
              <Loader text="Fetching slots..." />
            </div>
          ) : slots.length === 0 ? (
            <div className="no-slots-fallback">
              <p>No appointment slots found matching the criteria.</p>
              <button className="reset-search-btn" onClick={handleClearFilters}>
                Show Available Slots
              </button>
            </div>
          ) : (
            <>
              <div className="slots-grid">
                {slots.map((slot) => (
                  <SlotCard
                    key={slot._id}
                    slot={slot}
                    onBook={handleBookSlot}
                    isBooking={activeBookingId === slot._id && isBookingLoading}
                  />
                ))}
              </div>

              {/* Pagination controls */}
              {totalPages > 1 && (
                <div className="pagination-controls">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page === 1}
                    onClick={() => loadSlots(page - 1)}
                  >
                    Previous
                  </Button>
                  <span className="pagination-text">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page === totalPages}
                    onClick={() => loadSlots(page + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
};

export default SlotsPage;
