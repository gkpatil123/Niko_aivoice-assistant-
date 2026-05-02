/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, Power, PowerOff, Sparkles, Volume2, ShieldAlert } from 'lucide-react';
import { AudioStreamer } from '../lib/audio-streamer';
import { LiveSession, SessionState } from '../lib/live-session';

export default function NikoUI() {
  const [sessionState, setSessionState] = useState<SessionState>(SessionState.DISCONNECTED);
  const [error, setError] = useState<string | null>(null);
  const sessionRef = useRef<LiveSession | null>(null);
  const streamerRef = useRef<AudioStreamer | null>(null);

  const toggleSession = async () => {
    if (sessionState === SessionState.DISCONNECTED || sessionState === SessionState.ERROR) {
      setError(null);
      
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        setError("Gemini API Key is missing. Please set GEMINI_API_KEY in the Secrets panel.");
        return;
      }

      streamerRef.current = new AudioStreamer((base64) => {
        sessionRef.current?.sendAudio(base64);
      });

      sessionRef.current = new LiveSession(apiKey, {
        onStateChange: (state) => setSessionState(state),
        onAudioData: (base64) => streamerRef.current?.addAudioChunk(base64),
        onInterrupted: () => streamerRef.current?.clearQueue(),
        onError: (err) => setError(err),
      });

      try {
        await streamerRef.current.start();
        await sessionRef.current.connect();
      } catch (err: any) {
        setError(err.message || "Failed to start session");
        setSessionState(SessionState.ERROR);
      }
    } else {
      sessionRef.current?.disconnect();
      streamerRef.current?.stop();
      setSessionState(SessionState.DISCONNECTED);
    }
  };

  const getStatusText = () => {
    switch (sessionState) {
      case SessionState.DISCONNECTED: return "Ready to meet Niko?";
      case SessionState.CONNECTING: return "Summoning her charm...";
      case SessionState.CONNECTED: return "She's listening...";
      case SessionState.LISTENING: return "Speak your mind, darling.";
      case SessionState.SPEAKING: return "Niko is talking...";
      case SessionState.ERROR: return "Oops, something went wrong.";
      default: return "";
    }
  };

  return (
    <div className="fixed inset-0 bg-[#050505] text-white flex flex-overflow-hidden flex-col items-center justify-between p-8 font-sans overflow-hidden">
      {/* Background Glow */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-900/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-0 left-0 w-full h-[300px] bg-gradient-to-t from-purple-900/10 to-transparent" />
      </div>

      {/* Header */}
      <div className="z-10 w-full flex justify-between items-center text-zinc-500 text-xs font-mono tracking-widest uppercase">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${sessionState !== SessionState.DISCONNECTED ? 'bg-purple-500 animate-pulse' : 'bg-zinc-800'}`} />
          LIVE SESSION
        </div>
        <div>v3.1 LIVE</div>
      </div>

      {/* Center UI */}
      <div className="z-10 flex flex-col items-center gap-12 relative">
        {/* Visualizer Container */}
        <div className="relative w-64 h-64 flex items-center justify-center">
          {/* Pulsing Rings */}
          <AnimatePresence>
            {(sessionState === SessionState.LISTENING || sessionState === SessionState.SPEAKING) && (
              <>
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1.5, opacity: 0.1 }}
                  exit={{ opacity: 0 }}
                  transition={{ repeat: Infinity, duration: 2, ease: "easeOut" }}
                  className="absolute inset-0 border border-purple-500 rounded-full"
                />
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1.8, opacity: 0.05 }}
                  exit={{ opacity: 0 }}
                  transition={{ repeat: Infinity, duration: 2.5, ease: "easeOut", delay: 0.5 }}
                  className="absolute inset-0 border border-purple-400 rounded-full"
                />
              </>
            )}
          </AnimatePresence>

          {/* Main Button */}
          <motion.button
            id="niko-main-button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={toggleSession}
            className={`relative z-20 w-48 h-48 rounded-full flex items-center justify-center transition-all duration-700 shadow-2xl ${
              sessionState === SessionState.DISCONNECTED 
                ? 'bg-zinc-900 border border-zinc-800 group' 
                : sessionState === SessionState.ERROR
                ? 'bg-red-900/20 border border-red-500/50'
                : 'bg-purple-600/20 border border-purple-500/50'
            }`}
          >
            {/* Inner Glow */}
            <div className={`absolute inset-0 rounded-full transition-opacity duration-700 ${
              sessionState === SessionState.DISCONNECTED ? 'opacity-0' : 'opacity-100'
            } bg-gradient-to-tr from-purple-500/20 to-transparent blur-xl`} />

            {/* Icon */}
            {sessionState === SessionState.DISCONNECTED ? (
              <Power className="w-16 h-16 text-zinc-700 group-hover:text-zinc-500 transition-colors" />
            ) : sessionState === SessionState.ERROR ? (
                <ShieldAlert className="w-16 h-16 text-red-500" />
            ) : (
                <motion.div
                  animate={{ 
                    scale: sessionState === SessionState.SPEAKING ? [1, 1.1, 1] : 1,
                  }}
                  transition={{ repeat: Infinity, duration: 1 }}
                >
                    <Mic className="w-16 h-16 text-purple-400" />
                </motion.div>
            )}

            {/* Animated Segments (Futuristic UI detail) */}
            <div className="absolute inset-2 border-2 border-transparent border-t-purple-500/20 rounded-full animate-[spin_5s_linear_infinite]" />
            <div className="absolute inset-4 border border-transparent border-l-purple-500/10 rounded-full animate-[spin_8s_linear_infinite_reverse]" />
          </motion.button>
        </div>

        {/* Status Text */}
        <div className="flex flex-col items-center gap-2">
          <motion.h1 
            key={getStatusText()}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-2xl font-light tracking-wide text-zinc-200"
          >
            {getStatusText()}
          </motion.h1>
          {sessionState === SessionState.SPEAKING && (
            <div className="flex gap-1 h-3 items-center">
              {[1, 2, 3, 4, 5].map((i) => (
                <motion.div
                  key={i}
                  animate={{ height: [4, 12, 4] }}
                  transition={{ repeat: Infinity, duration: 0.5, delay: i * 0.1 }}
                  className="w-1 bg-purple-500/50 rounded-full"
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer / Error */}
      <div className="z-10 w-full flex flex-col items-center gap-4">
        <AnimatePresence>
          {error && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-red-500/10 border border-red-500/20 text-red-400 px-6 py-3 rounded-2xl text-sm flex items-center gap-3 max-w-md text-center"
            >
              <ShieldAlert className="w-5 h-5 shrink-0" />
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="text-zinc-600 text-[10px] tracking-widest uppercase flex items-center gap-4">
          <span>NIKO AI CORE</span>
          <div className="w-1 h-1 bg-zinc-800 rounded-full" />
          <span>EST. 2026</span>
          <div className="w-1 h-1 bg-zinc-800 rounded-full" />
          <span>GEMINI POWERED</span>
        </div>
      </div>
    </div>
  );
}
