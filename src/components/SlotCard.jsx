import React from 'react';
import Button from './Button';
import './SlotCard.css';

const SlotCard = ({ slot, onBook, isBooking = false }) => {
  const { startTime, endTime, status, date } = slot;
  
  // Format slot date for display
  const formatDate = (dateString) => {
    const options = { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' };
    return new Date(dateString).toLocaleDateString('en-US', options);
  };

  const isAvailable = status === 'available';

  return (
    <div className={`slot-card ${!isAvailable ? 'slot-card-booked' : ''}`}>
      <div className="slot-card-header">
        <span className="slot-date">{formatDate(date)}</span>
        <span className={`slot-status-badge badge-${status}`}>
          {status}
        </span>
      </div>
      
      <div className="slot-time-section">
        <div className="time-block">
          <span className="time-label">Start</span>
          <span className="time-value">{startTime}</span>
        </div>
        <div className="time-divider">→</div>
        <div className="time-block">
          <span className="time-label">End</span>
          <span className="time-value">{endTime}</span>
        </div>
      </div>

      <div className="slot-action">
        <Button
          variant={isAvailable ? 'primary' : 'outline'}
          size="sm"
          className="slot-book-btn"
          disabled={!isAvailable}
          isLoading={isBooking}
          onClick={() => onBook(slot._id)}
        >
          {isAvailable ? 'Book Appointment' : 'Unavailable'}
        </Button>
      </div>
    </div>
  );
};

export default SlotCard;
