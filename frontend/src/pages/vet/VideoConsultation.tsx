import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { io, Socket } from "socket.io-client";
import { Helmet } from "react-helmet-async";
import axios from "../../lib/axios";
import { API_URL } from "../../lib/utils";
import { useToast } from "@/hooks/use-toast";
import {
  Mic,
  MicOff,
  Video as VideoIcon,
  VideoOff,
  PhoneOff,
  Send,
  MessageSquare,
  FileText,
  Activity,
  Heart,
  User,
  AlertTriangle,
  FileSpreadsheet,
  CheckCircle,
  HelpCircle
} from "lucide-react";

interface ChatMessage {
  text: string;
  senderName: string;
  senderRole: string;
  timestamp: string;
}

const STUN_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

const VideoConsultation: React.FC = () => {
  const { appointmentId } = useParams<{ appointmentId: string }>();
  const { toast } = useToast();
  const navigate = useNavigate();

  // User details
  const [role, setRole] = useState<"vet" | "user" | "">("");
  const [userId, setUserId] = useState("");
  const [userName, setUserName] = useState("");
  
  // Appointment details
  const [appointment, setAppointment] = useState<any>(null);
  
  // UI states
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [showChat, setShowChat] = useState(true);
  const [isPeerConnected, setIsPeerConnected] = useState(false);
  const [isSimulated, setIsSimulated] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [messageText, setMessageText] = useState("");
  const [callDuration, setCallDuration] = useState(0);

  // Prescription states (Vet writes, User views in real-time)
  const [diagnosis, setDiagnosis] = useState("");
  const [medicines, setMedicines] = useState("");
  const [advice, setAdvice] = useState("");

  // Refs for WebRTC & Sockets
  const socketRef = useRef<Socket | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  // Load Auth Roles
  useEffect(() => {
    const vetStored = localStorage.getItem("vet");
    const userStored = localStorage.getItem("user");
    
    if (vetStored) {
      const vetObj = JSON.parse(vetStored);
      setRole("vet");
      setUserId(vetObj._id);
      setUserName(vetObj.name);
    } else if (userStored) {
      const userObj = JSON.parse(userStored);
      setRole("user");
      setUserId(userObj._id);
      setUserName(`${userObj.firstName || ""} ${userObj.lastName || ""}`.trim() || "Pet Owner");
    } else {
      toast({ title: "Authorization required to join call", variant: "destructive" });
      navigate("/login");
    }
  }, []);

  // Fetch Appointment Details
  useEffect(() => {
    if (!appointmentId) return;
    
    axios.get(`/appointments`).then((res) => {
      const found = res.data.find((a: any) => a._id === appointmentId);
      if (found) {
        setAppointment(found);
        setDiagnosis(found.notes || "");
        setMedicines(found.prescription || "");
      }
    }).catch((err) => {
      console.error("Failed to load appointment details:", err);
    });
  }, [appointmentId]);

  // Call Duration Timer
  useEffect(() => {
    const interval = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Socket Connection and WebRTC Setup
  useEffect(() => {
    if (!appointmentId || !role || !userId) return;

    // Connect socket
    const socket = io(API_URL);
    socketRef.current = socket;

    socket.emit("join-room", { appointmentId, role, userId });

    socket.on("peer-joined", async ({ socketId, role: peerRole }) => {
      setIsPeerConnected(true);
      toast({ title: `${peerRole === "vet" ? "Doctor" : "Client"} has joined the room!` });
      
      // If we are vet, let's create the offer
      if (role === "vet") {
        await initiateCall();
      }
    });

    socket.on("webrtc-signal", async ({ signalData }) => {
      try {
        if (!peerConnectionRef.current) {
          setupPeerConnection();
        }
        const pc = peerConnectionRef.current!;

        if (signalData.sdp) {
          await pc.setRemoteDescription(new RTCSessionDescription(signalData.sdp));
          if (signalData.sdp.type === "offer") {
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            socket.emit("webrtc-signal", { appointmentId, signalData: { sdp: pc.localDescription } });
          }
        } else if (signalData.candidate) {
          await pc.addIceCandidate(new RTCIceCandidate(signalData.candidate));
        }
      } catch (err) {
        console.error("Error handling WebRTC signal:", err);
      }
    });

    socket.on("chat-message", (message: ChatMessage) => {
      setChatMessages((prev) => [...prev, message]);
    });

    socket.on("prescription-draft", ({ prescription }) => {
      if (role === "user") {
        setDiagnosis(prescription.diagnosis || "");
        setMedicines(prescription.medicines || "");
        setAdvice(prescription.advice || "");
      }
    });

    // Start video stream
    startLocalVideo();

    return () => {
      cleanupStreams();
      socket.disconnect();
    };
  }, [appointmentId, role, userId]);

  // Sync Prescription Draft to Client
  useEffect(() => {
    if (role === "vet" && socketRef.current && appointmentId) {
      socketRef.current.emit("prescription-draft", {
        appointmentId,
        prescription: { diagnosis, medicines, advice }
      });
    }
  }, [diagnosis, medicines, advice, role, appointmentId]);

  const startLocalVideo = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      setupPeerConnection();
    } catch (err) {
      console.warn("Could not access media devices. Entering simulation mode.", err);
      setIsSimulated(true);
      setIsPeerConnected(true);
      toast({
        title: "Simulation Mode Active",
        description: "No camera found or permission denied. Interactive dummy call active.",
      });
    }
  };

  const setupPeerConnection = () => {
    const pc = new RTCPeerConnection(STUN_SERVERS);
    peerConnectionRef.current = pc;

    // Add local tracks to peer connection
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current!);
      });
    }

    pc.onicecandidate = (event) => {
      if (event.candidate && socketRef.current) {
        socketRef.current.emit("webrtc-signal", {
          appointmentId,
          signalData: { candidate: event.candidate },
        });
      }
    };

    pc.ontrack = (event) => {
      setIsPeerConnected(true);
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = event.streams[0];
      }
    };
  };

  const initiateCall = async () => {
    if (!peerConnectionRef.current) {
      setupPeerConnection();
    }
    const pc = peerConnectionRef.current!;
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      if (socketRef.current) {
        socketRef.current.emit("webrtc-signal", {
          appointmentId,
          signalData: { sdp: pc.localDescription },
        });
      }
    } catch (err) {
      console.error("Failed to create offer:", err);
    }
  };

  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    } else {
      setIsMuted(!isMuted);
    }
  };

  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoOff(!videoTrack.enabled);
      }
    } else {
      setIsVideoOff(!isVideoOff);
    }
  };

  const sendMessage = () => {
    if (!messageText.trim() || !socketRef.current || !appointmentId) return;

    const message: ChatMessage = {
      text: messageText,
      senderName: userName,
      senderRole: role,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    socketRef.current.emit("chat-message", { appointmentId, message });
    setChatMessages((prev) => [...prev, message]);
    setMessageText("");
  };

  const submitPrescription = async () => {
    try {
      // Save to MongoDB
      await axios.put(`/appointments/${appointmentId}`, {
        status: "completed",
        prescription: medicines,
        notes: diagnosis,
      });

      toast({ title: "✅ Consultation completed & prescription saved!" });
      
      // Update status on peer
      if (socketRef.current) {
        socketRef.current.emit("chat-message", {
          appointmentId,
          message: {
            text: "--- Consultation has been marked as Completed ---",
            senderName: "System",
            senderRole: "system",
            timestamp: new Date().toLocaleTimeString(),
          }
        });
      }

      cleanupStreams();
      navigate("/vet/dashboard");
    } catch (err) {
      toast({ title: "Failed to submit prescription", variant: "destructive" });
    }
  };

  const exitCall = () => {
    cleanupStreams();
    if (role === "vet") {
      navigate("/vet/dashboard");
    } else {
      navigate("/my-appointments");
    }
  };

  const cleanupStreams = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  return (
    <div className="min-h-screen bg-gray-955 text-white flex flex-col font-sans overflow-hidden">
      <Helmet>
        <title>Live Video Consultation | OSCPETS</title>
      </Helmet>

      {/* Top Header */}
      <header className="h-16 bg-gray-900 border-b border-gray-800 px-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <div className="h-2.5 w-2.5 rounded-full bg-red-500 animate-pulse" />
          <span className="text-sm font-bold tracking-wider font-sora">
            LIVE TELE-CONSULTATION
          </span>
          <span className="text-xs text-gray-400 font-mono bg-gray-800 px-2 py-0.5 rounded-md">
            {formatTime(callDuration)}
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold">
          {appointment && (
            <div className="hidden md:flex items-center gap-2">
              <span className="text-gray-400">Pet:</span>
              <span className="text-osc-cyan font-bold">{appointment.petName}</span>
              <span className="text-gray-600">|</span>
              <span className="text-gray-400">Owner:</span>
              <span className="text-white">{appointment.ownerName}</span>
            </div>
          )}
          {isSimulated && (
            <span className="px-2 py-0.5 bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 rounded-full flex items-center gap-1">
              <AlertTriangle size={12} /> Simulation Active
            </span>
          )}
        </div>
      </header>

      {/* Main Section */}
      <div className="flex-grow flex relative overflow-hidden">
        {/* Left Side: Video Streams */}
        <div className="flex-grow relative flex items-center justify-center p-4 bg-gray-950">
          
          {/* Main Display: Remote Stream */}
          <div className="w-full h-full rounded-[24px] overflow-hidden bg-gray-900 border border-gray-800 relative flex items-center justify-center shadow-inner">
            
            {isSimulated ? (
              // SIMULATED REMOTE FEED (Vet sees User, User sees Vet)
              <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-gray-900 via-slate-900 to-gray-950 relative">
                {/* Simulated canvas or graphics */}
                <div className="absolute top-8 left-8 flex items-center gap-3 bg-black/40 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/5">
                  <Activity className="text-emerald-400 animate-pulse" size={16} />
                  <span className="text-xs font-mono text-emerald-400 font-bold tracking-widest uppercase">Stream: Active (Encrypted)</span>
                </div>

                <div className="w-40 h-40 rounded-full bg-gradient-to-tr from-blue-500 to-cyan-400 flex items-center justify-center shadow-lg relative">
                  <div className="absolute inset-0 rounded-full bg-blue-500/20 animate-ping" />
                  <User size={64} className="text-white" />
                </div>

                <h3 className="text-xl font-bold mt-6 font-sora">
                  {role === "vet" 
                    ? `Pet Client: ${appointment?.ownerName || "Pet Parent"}` 
                    : `Consulting: Dr. ${appointment?.vetId?.name || "Veterinarian"}`}
                </h3>
                <p className="text-gray-400 text-sm mt-1">
                  Connecting live telemetry & pet status
                </p>

                {/* Animated soundwaves */}
                <div className="flex gap-1.5 mt-8 items-end h-8">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1].map((h, i) => (
                    <span 
                      key={i} 
                      style={{ 
                        height: `${h * 4}px`,
                        animationDelay: `${i * 0.05}s`
                      }} 
                      className="w-1 bg-gradient-to-t from-blue-600 to-cyan-400 rounded-full animate-bounce" 
                    />
                  ))}
                </div>

                {/* Live Pet Vitals Panel (Immersion Layer) */}
                <div className="mt-8 bg-black/40 backdrop-blur-md p-4 rounded-2xl border border-white/5 w-full max-w-sm grid grid-cols-3 gap-4 text-center">
                  <div className="space-y-1">
                    <Heart className="mx-auto text-red-500 animate-pulse" size={16} />
                    <div className="text-[10px] text-gray-400 font-bold uppercase">Heartbeat</div>
                    <div className="text-sm font-bold text-white font-mono">82 BPM</div>
                  </div>
                  <div className="space-y-1 border-x border-gray-800">
                    <Activity className="mx-auto text-sky-400" size={16} />
                    <div className="text-[10px] text-gray-400 font-bold uppercase">Breathing</div>
                    <div className="text-sm font-bold text-white font-mono">Stable</div>
                  </div>
                  <div className="space-y-1">
                    <FileSpreadsheet className="mx-auto text-yellow-400" size={16} />
                    <div className="text-[10px] text-gray-400 font-bold uppercase">Pet Temp</div>
                    <div className="text-sm font-bold text-white font-mono">101.4°F</div>
                  </div>
                </div>
              </div>
            ) : (
              // REAL WEBRTC REMOTE STREAM
              <>
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
                {!isPeerConnected && (
                  <div className="absolute inset-0 bg-gray-900/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-4">
                    <div className="w-12 h-12 rounded-full border-4 border-t-transparent border-osc-blue animate-spin" />
                    <div>
                      <h4 className="font-bold text-lg">Waiting for partner to connect...</h4>
                      <p className="text-xs text-gray-400 max-w-xs mt-1">
                        Send the patient the link or wait here. The session will automatically start when they join.
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Local Stream (Picture-in-Picture) */}
            <div className="absolute bottom-6 right-6 w-32 md:w-48 aspect-video rounded-2xl overflow-hidden bg-black border-2 border-gray-700 shadow-2xl z-10">
              {isSimulated || isVideoOff ? (
                <div className="w-full h-full flex items-center justify-center bg-gray-800">
                  <User size={24} className="text-gray-400" />
                </div>
              ) : (
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover transform -scale-x-100"
                />
              )}
              <div className="absolute bottom-2 left-2 bg-black/60 px-2 py-0.5 rounded text-[10px] font-bold">
                You ({role === "vet" ? "Dr." : ""} {userName.split(" ")[0]})
              </div>
            </div>

            {/* Video Controls Bar */}
            <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex items-center gap-3 bg-black/60 backdrop-blur-md px-6 py-3 rounded-full border border-white/10 z-10">
              <button
                onClick={toggleMute}
                className={`p-3 rounded-full transition-all ${
                  isMuted 
                    ? "bg-red-500 text-white" 
                    : "bg-gray-800 text-gray-300 hover:bg-gray-750"
                }`}
                title={isMuted ? "Unmute Mic" : "Mute Mic"}
              >
                {isMuted ? <MicOff size={18} /> : <Mic size={18} />}
              </button>

              <button
                onClick={toggleVideo}
                className={`p-3 rounded-full transition-all ${
                  isVideoOff 
                    ? "bg-red-500 text-white" 
                    : "bg-gray-800 text-gray-300 hover:bg-gray-750"
                }`}
                title={isVideoOff ? "Turn Video On" : "Turn Video Off"}
              >
                {isVideoOff ? <VideoOff size={18} /> : <VideoIcon size={18} />}
              </button>

              <button
                onClick={() => setShowChat(!showChat)}
                className={`p-3 rounded-full transition-all ${
                  showChat 
                    ? "bg-blue-600 text-white" 
                    : "bg-gray-800 text-gray-300 hover:bg-gray-750"
                }`}
                title="Toggle Chat"
              >
                <MessageSquare size={18} />
              </button>

              <button
                onClick={exitCall}
                className="p-3 bg-red-600 hover:bg-red-700 text-white rounded-full transition-all"
                title="Leave Session"
              >
                <PhoneOff size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: Chat & Prescription Panel */}
        {showChat && (
          <aside className="w-80 md:w-96 bg-gray-900 border-l border-gray-800 flex flex-col shrink-0">
            <div className="flex-grow flex flex-col overflow-hidden">
              
              {/* CHAT SECTION */}
              <div className="h-1/2 flex flex-col border-b border-gray-800 overflow-hidden">
                <div className="p-4 bg-gray-900 border-b border-gray-850 flex items-center gap-2">
                  <MessageSquare size={16} className="text-osc-cyan" />
                  <span className="font-bold text-xs font-sora">CONSULTATION CHAT</span>
                </div>
                
                {/* Chat Message List */}
                <div className="flex-grow overflow-y-auto p-4 space-y-3">
                  {chatMessages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`flex flex-col max-w-[85%] ${
                        m.senderRole === role 
                          ? "ml-auto items-end" 
                          : m.senderRole === "system"
                          ? "mx-auto items-center text-center w-full max-w-full"
                          : "items-start"
                      }`}
                    >
                      {m.senderRole !== "system" && (
                        <span className="text-[9px] text-gray-500 font-bold mb-0.5">
                          {m.senderName} ({m.senderRole})
                        </span>
                      )}
                      <div
                        className={`px-3 py-2 text-xs rounded-2xl ${
                          m.senderRole === "system"
                            ? "bg-transparent text-gray-500 italic font-medium"
                            : m.senderRole === role
                            ? "bg-blue-600 text-white rounded-tr-none"
                            : "bg-gray-800 text-gray-200 rounded-tl-none"
                        }`}
                      >
                        {m.text}
                      </div>
                      {m.senderRole !== "system" && (
                        <span className="text-[8px] text-gray-600 mt-0.5">{m.timestamp}</span>
                      )}
                    </div>
                  ))}
                  {chatMessages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center p-4 text-gray-600 font-medium">
                      <HelpCircle size={24} className="mb-1" />
                      <p className="text-[10px]">No messages yet.</p>
                      <p className="text-[9px]">Chat with your doctor/patient here.</p>
                    </div>
                  )}
                </div>

                {/* Chat Input */}
                <div className="p-3 bg-gray-900 border-t border-gray-800 flex gap-2">
                  <input
                    type="text"
                    placeholder="Type advice or message..."
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                    className="flex-grow px-3 py-2 rounded-xl bg-gray-800 border border-gray-700 text-xs focus:ring-1 focus:ring-blue-500 outline-none text-white placeholder-gray-550"
                  />
                  <button
                    onClick={sendMessage}
                    className="p-2 bg-blue-600 hover:bg-blue-700 rounded-xl text-white transition"
                  >
                    <Send size={14} />
                  </button>
                </div>
              </div>

              {/* PRESCRIPTION SECTION */}
              <div className="h-1/2 flex flex-col overflow-hidden bg-gray-900/50">
                <div className="p-4 bg-gray-900 border-b border-gray-850 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText size={16} className="text-yellow-500" />
                    <span className="font-bold text-xs font-sora">
                      {role === "vet" ? "PRESCRIPTION WORKSPACE" : "LIVE PRESCRIPTION BOARD"}
                    </span>
                  </div>
                  {role === "user" && (
                    <span className="text-[9px] bg-yellow-500/10 text-yellow-400 font-bold border border-yellow-500/20 px-2 py-0.5 rounded-full animate-pulse">
                      Live Syncing
                    </span>
                  )}
                </div>

                {role === "vet" ? (
                  // VET: Writable inputs
                  <div className="flex-grow overflow-y-auto p-4 space-y-4">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Clinical Notes / Diagnosis</label>
                      <textarea
                        value={diagnosis}
                        onChange={(e) => setDiagnosis(e.target.value)}
                        placeholder="e.g. Mild ear infection with swelling..."
                        className="w-full px-3 py-2 rounded-xl bg-gray-850 border border-gray-700 text-xs text-white focus:ring-1 focus:ring-blue-500 outline-none"
                        rows={2}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Prescribed Medicines & Dosage</label>
                      <textarea
                        value={medicines}
                        onChange={(e) => setMedicines(e.target.value)}
                        placeholder="e.g. Otomax Ear Drops - 2 drops daily for 7 days"
                        className="w-full px-3 py-2 rounded-xl bg-gray-850 border border-gray-700 text-xs text-white focus:ring-1 focus:ring-blue-500 outline-none"
                        rows={3}
                      />
                    </div>

                    <button
                      onClick={submitPrescription}
                      className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-500 hover:opacity-95 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle size={14} /> Submit & Complete Consultation
                    </button>
                  </div>
                ) : (
                  // USER: Read-only live display
                  <div className="flex-grow overflow-y-auto p-4 space-y-4">
                    <div className="bg-yellow-500/5 border border-yellow-500/10 rounded-xl p-3.5 space-y-3">
                      <div>
                        <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Diagnosis Notes</span>
                        <p className="text-xs text-gray-200 font-medium whitespace-pre-wrap">
                          {diagnosis || <span className="text-gray-600 italic">Doctor is diagnosing...</span>}
                        </p>
                      </div>

                      <div className="border-t border-gray-800/80 pt-3">
                        <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Medication Details</span>
                        <p className="text-xs text-gray-200 font-semibold whitespace-pre-wrap">
                          {medicines || <span className="text-gray-600 italic">No medication added yet...</span>}
                        </p>
                      </div>
                    </div>
                    
                    <p className="text-[10px] text-gray-500 italic text-center">
                      * This prescription updates dynamically as the doctor types. It will be saved permanently to your dashboard when complete.
                    </p>
                  </div>
                )}
              </div>

            </div>
          </aside>
        )}
      </div>
    </div>
  );
};

export default VideoConsultation;
