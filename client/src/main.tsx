import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Home from './pages/Home';
import Join from './pages/Join';
import Host from './pages/Host';
import './styles/index.css';
ReactDOM.createRoot(document.getElementById('root')!).render(
  <BrowserRouter><Routes>
    <Route path="/" element={<Home />} />
    <Route path="/join/:code?" element={<Join />} />
    <Route path="/host/:code" element={<Host />} />
  </Routes></BrowserRouter>
);
