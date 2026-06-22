import React from 'react';
import './Loader.css';

const Loader = ({ fullPage = false, text = 'Loading...' }) => {
  if (fullPage) {
    return (
      <div className="loader-wrapper loader-fullpage">
        <div className="loader-ring"></div>
        {text && <span className="loader-text">{text}</span>}
      </div>
    );
  }

  return (
    <div className="loader-wrapper">
      <div className="loader-ring"></div>
      {text && <span className="loader-text">{text}</span>}
    </div>
  );
};

export default Loader;
