import React, { useState } from 'react';
import { Calendar, Clock, CreditCard, CheckCircle, Star, Shield, Loader2, AlertCircle } from 'lucide-react';
import { getSession } from '../services/authService';

const CounselingSupport: React.FC = () => {
  const [selectedPlan, setSelectedPlan] = useState<'30min' | '60min' | null>(null);
  const [bookingStep, setBookingStep] = useState<'select' | 'confirm' | 'success'>('select');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleBook = (plan: '30min' | '60min') => {
    setSelectedPlan(plan);
    setBookingStep('confirm');
    setError('');
  };

  const confirmBooking = async () => {
    setLoading(true);
    setError('');
    
    try {
      const user = getSession();
      if (!user) throw new Error("Please log in to book.");

      // Safe access to ENV
      const API_URL = (import.meta.env?.VITE_API_URL || 'http://localhost:3001') + '/api';

      const response = await fetch(`${API_URL}/counseling/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, plan: selectedPlan })
      });

      if (!response.ok) throw new Error("Booking failed. Please try again.");

      setBookingStep('success');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (bookingStep === 'success') {
    return (
      <div className="max-w-2xl mx-auto bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 text-center animate-fade-in border border-gray-100 dark:border-gray-700">
        <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-10 h-10 text-green-600 dark:text-green-400" />
        </div>
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Booking Confirmed!</h2>
        <p className="text-gray-600 dark:text-gray-300 mb-6">
          Your {selectedPlan === '30min' ? '30-minute' : '1-hour'} session has been scheduled. 
          Our team will email you the secure video link within 2 hours.
        </p>
        <button 
          onClick={() => { setBookingStep('select'); setSelectedPlan(null); }}
          className="bg-indigo-600 text-white px-6 py-3 rounded-xl hover:bg-indigo-700 transition-colors font-medium"
        >
          Book Another Session
        </button>
      </div>
    );
  }

  return (
    <div className="w-full space-y-8 animate-fade-in">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Professional Counseling Support</h1>
        <p className="text-gray-500 dark:text-gray-400 max-w-2xl mx-auto text-lg">
          Connect with certified mental health professionals for personalized guidance and support.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* 30 Min Plan */}
        <div className={`relative bg-white dark:bg-gray-800 rounded-2xl p-8 border-2 transition-all cursor-pointer hover:shadow-xl ${selectedPlan === '30min' ? 'border-indigo-600 dark:border-indigo-500 shadow-indigo-100 dark:shadow-none' : 'border-gray-100 dark:border-gray-700 hover:border-indigo-200 dark:hover:border-indigo-900'}`}>
          <div className="absolute top-0 right-0 bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-200 text-xs font-bold px-3 py-1 rounded-bl-xl rounded-tr-xl">POPULAR</div>
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl">
              <Clock className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-800 dark:text-white">Quick Check-in</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm">30 Minutes Session</p>
            </div>
          </div>
          
          <ul className="space-y-3 mb-8">
            <li className="flex items-center gap-3 text-gray-600 dark:text-gray-300">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <span>Immediate stress relief</span>
            </li>
            <li className="flex items-center gap-3 text-gray-600 dark:text-gray-300">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <span>Guided grounding techniques</span>
            </li>
          </ul>

          <div className="flex items-center justify-between mt-auto pt-6 border-t border-gray-100 dark:border-gray-700">
            <div>
              <span className="text-3xl font-bold text-gray-900 dark:text-white">₹500</span>
              <span className="text-gray-400 text-sm">/session</span>
            </div>
            <button 
              onClick={() => handleBook('30min')}
              className="bg-gray-900 dark:bg-gray-700 text-white px-6 py-2 rounded-lg hover:bg-gray-800 dark:hover:bg-gray-600 transition-colors"
            >
              Book Now
            </button>
          </div>
        </div>

        {/* 1 Hour Plan */}
        <div className={`bg-white dark:bg-gray-800 rounded-2xl p-8 border-2 transition-all cursor-pointer hover:shadow-xl ${selectedPlan === '60min' ? 'border-purple-600 dark:border-purple-500 shadow-purple-100 dark:shadow-none' : 'border-gray-100 dark:border-gray-700 hover:border-purple-200 dark:hover:border-purple-900'}`}>
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-xl">
              <Calendar className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-800 dark:text-white">Deep Therapy</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm">60 Minutes Session</p>
            </div>
          </div>
          
          <ul className="space-y-3 mb-8">
            <li className="flex items-center gap-3 text-gray-600 dark:text-gray-300">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <span>In-depth emotional analysis</span>
            </li>
            <li className="flex items-center gap-3 text-gray-600 dark:text-gray-300">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <span>Long-term coping strategies</span>
            </li>
          </ul>

          <div className="flex items-center justify-between mt-auto pt-6 border-t border-gray-100 dark:border-gray-700">
            <div>
              <span className="text-3xl font-bold text-gray-900 dark:text-white">₹900</span>
              <span className="text-gray-400 text-sm">/session</span>
            </div>
            <button 
              onClick={() => handleBook('60min')}
              className="bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 transition-colors"
            >
              Book Now
            </button>
          </div>
        </div>
      </div>

      {/* Trust Indicators */}
      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-transparent dark:border-gray-700">
           <Shield className="w-8 h-8 text-indigo-500" />
           <div>
              <h4 className="font-bold text-gray-800 dark:text-white">100% Confidential</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400">Private & encrypted calls</p>
           </div>
        </div>
        <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-transparent dark:border-gray-700">
           <Star className="w-8 h-8 text-yellow-500" />
           <div>
              <h4 className="font-bold text-gray-800 dark:text-white">Certified Experts</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400">Licensed therapists only</p>
           </div>
        </div>
        <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-transparent dark:border-gray-700">
           <CreditCard className="w-8 h-8 text-green-500" />
           <div>
              <h4 className="font-bold text-gray-800 dark:text-white">Secure Payment</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400">Refund protection included</p>
           </div>
        </div>
      </div>

      {/* Confirmation Modal Overlay */}
      {bookingStep === 'confirm' && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-md w-full shadow-2xl animate-fade-in-up border border-gray-100 dark:border-gray-700">
            <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Confirm Booking</h3>
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg mb-6">
              <div className="flex justify-between mb-2">
                <span className="text-gray-600 dark:text-gray-300">Session Type</span>
                <span className="font-bold text-gray-900 dark:text-white">{selectedPlan === '30min' ? '30 Minutes' : '1 Hour'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-300">Price</span>
                <span className="font-bold text-indigo-600 dark:text-indigo-400">{selectedPlan === '30min' ? '₹500' : '₹900'}</span>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-sm rounded-lg flex items-center gap-2">
                 <AlertCircle className="w-4 h-4" /> {error}
              </div>
            )}

            <div className="flex gap-3">
              <button 
                onClick={() => setBookingStep('select')}
                disabled={loading}
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 font-medium"
              >
                Cancel
              </button>
              <button 
                onClick={confirmBooking}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium flex justify-center items-center gap-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><CreditCard className="w-4 h-4" /> Pay & Confirm</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CounselingSupport;
