import { useState } from 'react';
import { Routes, Route } from 'react-router-dom';

import Header from './layout/Header.jsx';
import Footer from './layout/Footer.jsx';

import Home from './pages'; 
import About from './pages/About.jsx';
import Accessibility from './pages/Accessibility.jsx';
import Contact from './pages/Contact.jsx';
import NotFound from './pages/NotFound.jsx';
import PrivacyPolicy from './pages/PrivacyPolicy';
import Admin from './pages/Admin';

import TheLore from './pages/TheLore.jsx';
import TheLorePost from './pages/TheLorePost.jsx';
import DevLog from './pages/DevLog.jsx';
import DevLogPost from './pages/DevLogPost.jsx';
import TheCrew from './pages/TheCrew.jsx';
import CrewMember from './pages/CrewMember.jsx';
import TheCrypt from './pages/TheCrypt.jsx';

import CryptidMixup from './games/cryptid-mixup/CryptidMixup.jsx';
import CryptacToe from './games/cryptac-toe/CryptacToe.jsx';
import Cryptipong from './games/cryptipong/Cryptipong.jsx';
import LongfireFour from './games/longfire-four/LongfireFour.jsx';
import DypetsBrikker from './games/dypets-brikker/DypetsBrikker.jsx';
import ControlledChaos from './games/controlled-chaos/ControlledChaos.jsx';


export default function App() {

  return (
    <div id="page" className="content">
      <Header />
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/accessibility" element={<Accessibility />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/the-lore" element={<TheLore />} />
          <Route path="/the-lore/:slug" element={<TheLorePost />} />
          <Route path="/dev-log" element={<DevLog />} />
          <Route path="/dev-log/:slug" element={<DevLogPost />} />
          <Route path="/the-crew" element={<TheCrew />} />
          <Route path="/the-crew/:slug" element={<CrewMember />} />
          <Route path="/the-crypt/cryptid-mixup" element={<CryptidMixup />} />
          <Route path="/the-crypt/cryptac-toe" element={<CryptacToe />} />
          <Route path="/the-crypt/cryptipong" element={<Cryptipong />} />
          <Route path="/the-crypt/longfire-four" element={<LongfireFour />} />
          <Route path="/the-crypt/dypets-brikker" element={<DypetsBrikker />} />
          <Route path="/the-crypt/controlled-chaos" element={<ControlledChaos />} />
          <Route path="/the-crypt" element={<TheCrypt />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}