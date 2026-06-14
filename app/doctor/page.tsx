"use client";

import { useEffect, useState } from "react";
import {
  collection,
  onSnapshot,
  query,
  where,
  orderBy,
  doc,
  updateDoc,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User,
} from "firebase/auth";

type Appointment = {
  id: string;
  name: string;
  email: string;
  doctor: string;
  date: string;
  tokenNumber: number;
  status: string;
};

export default function DoctorPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState("Dr Sharma");
  const [loading, setLoading] = useState(true);
  const [doctorDelay, setDoctorDelay] =
    useState<number>(0);
  const [customDelay, setCustomDelay] =
    useState<number>(0);
  const [user, setUser] =
    useState<User | null>(null);

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [authLoading, setAuthLoading] =
    useState(true);
  const [isPaused, setIsPaused] =
    useState(false);
  const [emergencyActive, setEmergencyActive] =
    useState(false);
  const doctors = ["Dr Sharma", "Dr Mehta", "Dr Rao"];
  const allowedDoctors = [
    "doctor@mediflow.com",
    "drmehta@mediflow.com",
    "drrao@mediflow.com",
  ];
  useEffect(() => {

    const unsubscribe =
      onAuthStateChanged(auth, (currentUser) => {


        if (
          currentUser &&
          !allowedDoctors.includes(
            currentUser.email || ""
          )
        ) {

          signOut(auth);

          alert("Unauthorized Doctor Account");

          return;
        }

        setUser(currentUser);
        setAuthLoading(false);

      });

    return () => unsubscribe();

  }, []);
  useEffect(() => {

    const settingsRef =
      doc(db, "system", "queueSettings");

    const unsubscribe =
      onSnapshot(settingsRef, (snapshot) => {

        if (snapshot.exists()) {

          setDoctorDelay(
            snapshot.data().doctorDelay || 0
          );

          setIsPaused(
            snapshot.data().isPaused || false
          );
          setEmergencyActive(
            snapshot.data().emergencyActive || false
          );

        }

      });

    return () => unsubscribe();

  }, []);
  useEffect(() => {
    setLoading(true);

    const appointmentsRef = collection(db, "appointments");

    const q = query(
      appointmentsRef,
      where("doctor", "==", selectedDoctor),
      where("status", "==", "active"),
      orderBy("tokenNumber")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const queueData = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<Appointment, "id">),
        }));

        setAppointments(queueData);
        setLoading(false);
      },
      (error) => {
        console.error("Firestore queue listener error:", error);
        setAppointments([]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [selectedDoctor]);
  const handleLogin = async () => {

    try {

      await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

    } catch (error: any) {

      alert(error.message);

    }

  };

  const handleLogout = async () => {

    await signOut(auth);

  };
  const handleEmergencyOverride = async (
    patientId: string
  ) => {

    try {

      const patientRef =
        doc(db, "appointments", patientId);

      await updateDoc(patientRef, {
        tokenNumber: currentPatient
          ? currentPatient.tokenNumber + 1
          : 1,
      });

      alert("Emergency Override Activated");

    } catch (error) {

      console.error(error);

      alert("Emergency Override Failed");

    }

  };
  const handleNextPatient = async () => {

    if (appointments.length === 0) return;

    try {
      const currentPatient = appointments[0];
      const patientRef = doc(db, "appointments", currentPatient.id);

      await updateDoc(patientRef, {
        status: "completed",
      });

      alert(`Token #${currentPatient.tokenNumber} completed`);
    } catch (error) {
      console.error(error);
      alert("Failed to move queue");
    }
  };

  const currentPatient = appointments[0];
  const nextPatient = appointments[1];
  const patientsWaiting = appointments.length;
  const queueHealth =
    appointments.length <= 5
      ? "Smooth"
      : appointments.length <= 10
        ? "Moderate"
        : "Busy";

  const avgWaitTime = appointments.length * 8;
  if (authLoading) {
    return (
      <main className="min-h-screen bg-[#050816] flex items-center justify-center text-white">
        Loading...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-[#050816] flex items-center justify-center px-6">
        <div className="w-full max-w-md bg-[#0B1120] border border-white/10 rounded-[35px] p-8 shadow-2xl">

          <h1 className="text-4xl font-bold text-center mb-8 bg-gradient-to-r from-green-400 to-emerald-500 bg-clip-text text-transparent">
            Doctor Login
          </h1>

          <input
            type="email"
            placeholder="Doctor Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-[#1E293B] rounded-xl px-4 py-4 mb-4 text-white outline-none"
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-[#1E293B] rounded-xl px-4 py-4 mb-6 text-white outline-none"
          />

          <button
            onClick={handleLogin}
            className="w-full bg-gradient-to-r from-green-600 to-emerald-500 rounded-xl py-4 text-xl font-bold"
          >
            Login
          </button>

        </div>
      </main>
    );
  }


  return (
    <main className="min-h-screen bg-[#050816] text-white px-6 py-10">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-10 flex justify-between items-start">

          <div>
            <h1 className="text-5xl font-bold mb-3 bg-gradient-to-r from-green-400 to-emerald-500 bg-clip-text text-transparent">
              Doctor Dashboard
            </h1>

            <p className="text-gray-400 text-lg">
              Real-time patient queue management system.
            </p>
          </div>
          <div className="flex gap-3 mt-4 flex-wrap">

            {isPaused && (
              <span className="bg-red-500/20 border border-red-500 px-4 py-2 rounded-full text-red-400 font-semibold">
                Queue Paused
              </span>
            )}

            {doctorDelay > 0 && (
              <span className="bg-yellow-500/20 border border-yellow-500 px-4 py-2 rounded-full text-yellow-400 font-semibold">
                Delay: {doctorDelay} mins
              </span>
            )}

            {emergencyActive && (
              <span className="bg-red-500/20 border border-red-500 px-4 py-2 rounded-full text-red-400 font-semibold">
                Emergency Active
              </span>
            )}

          </div>

          <button
            onClick={handleLogout}
            className="bg-red-600 hover:bg-red-700 px-5 py-3 rounded-xl font-bold"
          >
            Logout
          </button>

        </div>

        {/* Doctor Selection */}
        <div className="grid md:grid-cols-3 gap-4 mb-10">
          {doctors.map((doctor) => (
            <button
              key={doctor}
              onClick={() => setSelectedDoctor(doctor)}
              className={`rounded-2xl p-5 transition-all duration-300 border text-left ${selectedDoctor === doctor
                ? "bg-green-500/20 border-green-400"
                : "bg-[#0B1120] border-white/10 hover:border-green-400/40"
                }`}
            >
              <h2 className="text-2xl font-bold">{doctor}</h2>
              <p className="text-gray-400 mt-2">Active Queue Monitoring</p>
            </button>
          ))}
        </div>

        {/* Main Grid */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Queue Panel */}
          <div className="lg:col-span-2 bg-[#0B1120]/80 border border-white/10 rounded-[35px] p-8 shadow-2xl">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-3xl font-bold text-cyan-400">Live Queue</h2>
                <p className="text-gray-400 mt-2">{selectedDoctor}</p>
              </div>

              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-cyan-400 rounded-full animate-pulse"></div>
                <span className="text-gray-400">LIVE</span>
              </div>
            </div>

            {loading ? (
              <div className="bg-[#1E293B] rounded-2xl p-8 text-center text-gray-400">
                Loading Queue...
              </div>
            ) : appointments.length === 0 ? (
              <div className="bg-[#1E293B] rounded-2xl p-8 text-center text-gray-400">
                No active patients in queue.
              </div>
            ) : (
              <div className="space-y-4">
                {appointments.map((patient, index) => (
                  <div
                    key={patient.id}
                    className={`rounded-2xl p-5 flex items-center justify-between border ${index === 0
                      ? "bg-cyan-500/10 border-cyan-400"
                      : "bg-[#1E293B] border-white/5"
                      }`}
                  >
                    <div>
                      <p className="text-gray-400 text-sm mb-1">
                        {index === 0
                          ? "Current Consultation"
                          : `${index} Patients Ahead`}
                      </p>

                      <h3 className="text-2xl font-bold">
                        Token #{patient.tokenNumber}
                      </h3>

                      <p className="font-semibold text-lg">
                        {patient.name}
                      </p>

                      <p className="text-gray-400 mt-2">
                        {patient.email}
                      </p>
                    </div>

                    <div className="text-right">
                      {index === 0 ? (
                        <span className="text-cyan-400 font-bold">
                          IN CONSULTATION
                        </span>
                      ) : (
                        <span className="text-yellow-400 font-bold">
                          WAITING
                        </span>

                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Side */}
          <div className="space-y-8">
            {/* Queue Controls */}
            <div className="bg-[#0B1120]/80 border border-white/10 rounded-[35px] p-8 shadow-2xl">
              <h2 className="text-3xl font-bold text-green-400 mb-8">
                Queue Controls
              </h2>

              <button
                onClick={handleNextPatient}
                className="w-full bg-gradient-to-r from-green-600 to-emerald-500 hover:scale-[1.01] transition-all duration-300 rounded-2xl py-5 text-xl font-bold shadow-2xl mb-5"
              >
                Next Patient
              </button>



              <button
                onClick={async () => {

                  const settingsRef =
                    doc(db, "system", "queueSettings");

                  await updateDoc(settingsRef, {
                    isPaused: !isPaused,
                    queueMessage: !isPaused
                      ? "Queue Temporarily Paused"
                      : "",
                  });

                }}
                className="w-full bg-gradient-to-r from-red-600 to-pink-500 hover:scale-[1.01] transition-all duration-300 rounded-2xl py-5 text-xl font-bold shadow-2xl"
              >
                {isPaused ? "Resume Queue" : "Pause Queue"}
              </button>
              <div className="mt-6">

                <p className="text-gray-400 mb-4">
                  Consultation Delay Control
                </p>

                <div className="grid grid-cols-3 gap-3">

                  <button
                    onClick={async () => {

                      const settingsRef =
                        doc(db, "system", "queueSettings");

                      await updateDoc(settingsRef, {
                        doctorDelay: doctorDelay + 5,
                      });

                    }}
                    className="bg-yellow-500/20 border border-yellow-400 rounded-xl py-3 font-semibold"
                  >
                    +5 mins
                  </button>

                  <button
                    onClick={async () => {

                      const settingsRef =
                        doc(db, "system", "queueSettings");

                      await updateDoc(settingsRef, {
                        doctorDelay: doctorDelay + 10,
                      });

                    }}
                    className="bg-orange-500/20 border border-orange-400 rounded-xl py-3 font-semibold"
                  >
                    +10 mins
                  </button>

                  <button
                    onClick={async () => {

                      const settingsRef =
                        doc(db, "system", "queueSettings");

                      await updateDoc(settingsRef, {
                        doctorDelay: 0,
                      });

                    }}
                    className="bg-cyan-500/20 border border-cyan-400 rounded-xl py-3 font-semibold"
                  >
                    Reset
                  </button>

                </div>
                <div className="mt-4">

                  <input
                    type="number"
                    placeholder="Custom delay (mins)"
                    value={customDelay}
                    onChange={(e) =>
                      setCustomDelay(Number(e.target.value))
                    }
                    className="w-full bg-[#1E293B] border border-white/10 rounded-xl px-4 py-3 text-white outline-none"
                  />

                  <button
                    onClick={async () => {

                      const settingsRef =
                        doc(db, "system", "queueSettings");

                      await updateDoc(settingsRef, {
                        doctorDelay:
                          doctorDelay + customDelay,
                      });

                    }}

                    className="w-full mt-3 bg-gradient-to-r from-purple-600 to-pink-500 rounded-xl py-3 font-bold"
                  >
                    Apply Custom Delay
                  </button>

                </div>
              </div>
            </div>
            <div className="bg-[#0B1120]/80 border border-white/10 rounded-[35px] p-8 shadow-2xl">

              <h2 className="text-3xl font-bold text-red-400 mb-8">
                Emergency Management
              </h2>

              <button
                onClick={async () => {

                  try {

                    const settingsRef =
                      doc(db, "system", "queueSettings");

                    await updateDoc(settingsRef, {
                      emergencyActive: true,
                      emergencyDelay: 15,
                    });

                  } catch (error) {

                    console.error(error);

                    alert("Emergency Activation Failed");

                  }

                }}
                className="w-full bg-gradient-to-r from-red-600 to-orange-500 rounded-2xl py-5 text-xl font-bold shadow-2xl mb-4"
              >
                🚨 Activate Emergency
              </button>

              <button
                onClick={async () => {

                  const settingsRef =
                    doc(db, "system", "queueSettings");

                  await updateDoc(settingsRef, {
                    emergencyActive: false,
                    emergencyDelay: 0,
                  });

                }}
                className="w-full bg-gradient-to-r from-green-600 to-emerald-500 rounded-2xl py-5 text-xl font-bold shadow-2xl"
              >
                ✅ Resolve Emergency
              </button>

              <div className="mt-5 text-center">

                <span
                  className={`font-bold ${emergencyActive
                    ? "text-red-400"
                    : "text-green-400"
                    }`}
                >
                  {emergencyActive
                    ? "🚨 EMERGENCY ACTIVE"
                    : "🟢 NORMAL OPERATION"}
                </span>

              </div>

            </div>
            {/* Live Queue Intelligence */}
            <div className="bg-[#0B1120]/80 border border-white/10 rounded-[35px] p-8 shadow-2xl">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-3xl font-bold text-cyan-400">
                  Live Queue Intelligence
                </h2>

                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-cyan-400 rounded-full animate-pulse"></div>
                  <span className="text-gray-400">LIVE</span>
                </div>
              </div>

              <div className="space-y-5">
                {/* Current Patient */}
                <div className="bg-cyan-500/10 border border-cyan-400 rounded-3xl p-6">
                  <p className="text-cyan-300 text-sm mb-2">
                    CURRENT CONSULTATION
                  </p>

                  <h3 className="text-4xl font-bold mb-2">
                    {currentPatient ? `#${currentPatient.tokenNumber}` : "--"}
                  </h3>

                  <p className="text-gray-300">
                    {currentPatient ? currentPatient.email : "No Active Patient"}
                  </p>
                </div>

                {/* Next Patient */}
                <div className="bg-[#1E293B] rounded-2xl p-5 flex justify-between items-center">
                  <div>
                    <p className="text-gray-400 text-sm">Next Patient</p>
                    <h3 className="text-2xl font-bold mt-1">
                      {nextPatient ? `#${nextPatient.tokenNumber}` : "--"}
                    </h3>
                  </div>

                  <span className="text-yellow-400 font-semibold">Be Ready</span>
                </div>

                {/* Patients Waiting */}
                <div className="bg-[#1E293B] rounded-2xl p-5 flex justify-between items-center">
                  <div>
                    <p className="text-gray-400 text-sm">Patients Waiting</p>
                    <h3 className="text-2xl font-bold mt-1">{patientsWaiting}</h3>
                  </div>

                  <span className="text-green-400 font-semibold">Active Queue</span>
                </div>

                {/* Queue Health */}
                <div className="bg-[#1E293B] rounded-2xl p-5 flex justify-between items-center">
                  <div>
                    <p className="text-gray-400 text-sm">Queue Health</p>
                    <h3 className="text-2xl font-bold mt-1">{queueHealth}</h3>
                  </div>

                  <span
                    className={`font-semibold ${queueHealth === "Smooth"
                      ? "text-green-400"
                      : queueHealth === "Moderate"
                        ? "text-yellow-400"
                        : "text-red-400"
                      }`}
                  >
                    {queueHealth}
                  </span>
                </div>

                {/* Avg Wait */}
                {/* Doctor Delay */}
                <div className="bg-[#1E293B] rounded-2xl p-5 flex justify-between items-center">

                  <div>
                    <p className="text-gray-400 text-sm">
                      Doctor Delay
                    </p>

                    <h3 className="text-2xl font-bold mt-1">
                      {doctorDelay} mins
                    </h3>
                  </div>

                  <span className="text-red-400 font-semibold">
                    Live Adjustment
                  </span>

                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-10 text-center text-gray-500 text-sm">
        MediFlow Smart Hospital Queue System • Real-Time Healthcare Operations
      </div>
    </main >
  );
}
