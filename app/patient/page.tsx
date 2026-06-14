"use client";

import { useEffect, useState } from "react";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  User,
} from "firebase/auth";

import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  serverTimestamp, onSnapshot,
  orderBy,
  limit,
  doc,

} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";

export default function PatientPage() {
  const [user, setUser] = useState<User | null>(null);

  const [loading, setLoading] = useState(true);

  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [doctor, setDoctor] = useState("Dr Sharma");

  const [date, setDate] = useState("");
  const [patientName, setPatientName] =
    useState("");


  const [bookingSuccess, setBookingSuccess] = useState(false);

  const [tokenNumber, setTokenNumber] = useState<number | null>(null);

  const [existingAppointment, setExistingAppointment] =
    useState<any>(null);
  const [currentToken, setCurrentToken] =
    useState<number>(1);

  const [patientsAhead, setPatientsAhead] =
    useState<number>(0);
  const [isPaused, setIsPaused] =
    useState(false);

  const [queueMessage, setQueueMessage] =
    useState("");
  const [notification, setNotification] =
    useState("");

  const [showNotification, setShowNotification] =
    useState(false);

  const [lastPatientsAhead, setLastPatientsAhead] =
    useState<number | null>(null);

  const [lastPausedState, setLastPausedState] =
    useState(false);

  const [emergencyActive, setEmergencyActive] =
    useState(false);

  const [lastEmergencyState, setLastEmergencyState] =
    useState(false);

  const [emergencyDelay, setEmergencyDelay] =
    useState(0);

  const doctors = [
    {
      name: "Dr Sharma",
      specialization: "Cardiologist",
      avgTime: "12 mins",
    },
    {
      name: "Dr Mehta",
      specialization: "Neurologist",
      avgTime: "10 mins",
    },
    {
      name: "Dr Rao",
      specialization: "General Physician",
      avgTime: "8 mins",
    },
  ];
  const doctorConsultationTimes: any = {
    "Dr Sharma": 12,
    "Dr Mehta": 10,
    "Dr Rao": 8,
  };


  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {
        setUser(currentUser);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {
        setUser(currentUser);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);


  useEffect(() => {

    if (!user) return;

    const fetchExistingAppointment = async () => {

      try {

        const appointmentsRef =
          collection(db, "appointments");

        const q = query(
          appointmentsRef,
          where("email", "==", user.email),
          where("status", "==", "active"),
          limit(1)
        );

        const snapshot = await getDocs(q);

        if (!snapshot.empty) {

          const existingData =
            snapshot.docs[0].data();

          setExistingAppointment(existingData);

          setTokenNumber(
            existingData.tokenNumber
          );

          setDoctor(
            existingData.doctor
          );

          setDate(
            existingData.date
          );

          setBookingSuccess(true);

        }

      } catch (error) {

        console.error(
          "Failed to restore appointment",
          error
        );

      }

    };

    fetchExistingAppointment();

  }, [user]);
  useEffect(() => {

    if (!user) return;

    const fetchUserName = async () => {

      const usersRef =
        collection(db, "users");

      const userQuery = query(
        usersRef,
        where("email", "==", user.email),
        limit(1)
      );

      const userSnapshot =
        await getDocs(userQuery);

      if (!userSnapshot.empty) {

        setPatientName(
          userSnapshot.docs[0].data().name
        );

      }

    };

    fetchUserName();

  }, [user]);
  const [doctorDelay, setDoctorDelay] =
    useState<number>(0);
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

          setQueueMessage(
            snapshot.data().queueMessage || ""
          );
          setEmergencyActive(
            snapshot.data().emergencyActive || false
          );

          setEmergencyDelay(
            snapshot.data().emergencyDelay || 0
          );

        }

      });

    return () => unsubscribe();

  }, []);

  const estimatedWait =
    (
      patientsAhead *
      doctorConsultationTimes[doctor]
    )
    + doctorDelay
    + emergencyDelay;
  useEffect(() => {

    const appointmentsRef =
      collection(db, "appointments");

    const q = query(
      appointmentsRef,
      where("doctor", "==", doctor),
      where("date", "==", date),
      where("status", "==", "active"),
      orderBy("tokenNumber")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {

      if (!snapshot.empty) {

        const firstPatient =
          snapshot.docs[0].data();

        const liveCurrentToken =
          firstPatient.tokenNumber;

        setCurrentToken(liveCurrentToken);

        if (tokenNumber) {

          const ahead =
            Math.max(
              tokenNumber - liveCurrentToken,
              0
            );

          setPatientsAhead(ahead);
        }
        else {

          setCurrentToken(1);

          setPatientsAhead(0);

        }
      }
    });

    return () => unsubscribe();

  }, [doctor, tokenNumber]);
  useEffect(() => {

    if (!tokenNumber) return;

    // Queue milestones

    if (
      lastPatientsAhead !== null &&
      patientsAhead !== lastPatientsAhead
    ) {

      if (patientsAhead === 15) {

        setNotification(
          "🔔 15 patients remaining before your consultation."
        );

        setShowNotification(true);

      }

      else if (patientsAhead === 10) {

        setNotification(
          "🔔 Only 10 patients remaining. Please stay aware."
        );

        setShowNotification(true);

      }

      else if (patientsAhead === 5) {

        setNotification(
          "🔔 Final 5 patients before your consultation."
        );

        setShowNotification(true);

      }

      else if (
        patientsAhead <= 4 &&
        patientsAhead > 0
      ) {

        setNotification(
          `🔔 ${patientsAhead} patients remaining before your turn.`
        );

        setShowNotification(true);

      }

      else if (patientsAhead === 0) {

        setNotification(
          "🚀 It's your turn. Please proceed to consultation."
        );

        setShowNotification(true);

      }

    }

    setLastPatientsAhead(
      patientsAhead
    );

  }, [patientsAhead, tokenNumber]);
  useEffect(() => {

    if (lastPausedState !== isPaused) {

      if (isPaused) {

        setNotification(
          "🚫 Queue Temporarily Paused"
        );

        setShowNotification(true);

      } else if (lastPausedState !== false) {

        setNotification(
          "✅ Queue Resumed"
        );

        setShowNotification(true);

      }

      setLastPausedState(isPaused);

    }

  }, [isPaused]);
  useEffect(() => {

    if (
      lastEmergencyState !== emergencyActive
    ) {

      if (emergencyActive) {

        setNotification(
          "🚨 Emergency Case Active. Waiting time updated."
        );

        setShowNotification(true);

      } else if (
        lastEmergencyState !== false
      ) {

        setNotification(
          "✅ Emergency Resolved. Queue resumed normally."
        );

        setShowNotification(true);

      }

      setLastEmergencyState(
        emergencyActive
      );

    }

  }, [emergencyActive]);
  useEffect(() => {

    if (!showNotification) return;

    const timer =
      setTimeout(() => {

        setShowNotification(false);

      }, 6000);

    return () => clearTimeout(timer);

  }, [showNotification]);


  const handleAuth = async () => {
    try {
      if (isSignup) {

        const userCredential =
          await createUserWithEmailAndPassword(
            auth,
            email,
            password
          );

        await addDoc(
          collection(db, "users"),
          {
            uid: userCredential.user.uid,
            name: name,
            email: email,
            createdAt: serverTimestamp(),
          }
        );

      } else {
        await signInWithEmailAndPassword(
          auth,
          email,
          password
        );
      }
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleBooking = async () => {
    if (!user) return;

    if (!date) {
      alert("Please select appointment date");
      return;
    }

    try {
      const appointmentsRef =
        collection(db, "appointments");

      /* CHECK EXISTING ACTIVE APPOINTMENT */

      const existingQuery = query(
        appointmentsRef,
        where("email", "==", user.email),
        where("doctor", "==", doctor),
        where("date", "==", date),
        where("status", "==", "active")
      );

      const existingSnapshot =
        await getDocs(existingQuery);

      if (!existingSnapshot.empty) {
        const existingData =
          existingSnapshot.docs[0].data();

        setExistingAppointment(existingData);

        setTokenNumber(existingData.tokenNumber);

        alert(
          `You already have Token #${existingData.tokenNumber}`
        );

        return;
      }

      /* GENERATE TOKEN */

      const tokenQuery = query(
        appointmentsRef,
        where("doctor", "==", doctor),
        where("date", "==", date)
      );

      const tokenSnapshot =
        await getDocs(tokenQuery);

      const nextToken =
        tokenSnapshot.docs.length + 1;

      /* SAVE BOOKING */

      await addDoc(appointmentsRef, {
        name: patientName,
        email: user.email,
        doctor,
        date,
        tokenNumber: nextToken,
        status: "active",
        createdAt: serverTimestamp(),
      });

      setTokenNumber(nextToken);

      setBookingSuccess(true);

      setExistingAppointment(null);

      alert(
        `Appointment booked successfully. Token #${nextToken}`
      );
    } catch (error) {
      console.error(error);

      alert("Booking failed");
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#050816] flex items-center justify-center text-white">
        <h1 className="text-3xl font-bold">
          Loading...
        </h1>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#050816] text-white px-6 py-10">
      {showNotification && (

        <div
          className="
          fixed top-6 right-6 z-50
          bg-[#0B1120]
          border border-cyan-400
          text-white
          px-6 py-5
          rounded-2xl
          shadow-[0_0_25px_rgba(34,211,238,0.35)]
          max-w-sm
          animate-pulse
          "
        >
          <p className="font-bold text-lg">
            {notification}
          </p>
        </div>

      )}

      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="mb-10">

          <h1 className="text-5xl font-bold mb-3 bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
            Patient Portal
          </h1>

          <p className="text-gray-400 text-lg">
            Smart appointment booking and live queue tracking.
          </p>

        </div>

        {/* LOGIN */}
        {!user ? (

          <div className="max-w-2xl mx-auto bg-[#0B1120]/80 border border-white/10 rounded-[35px] p-10 shadow-2xl">

            <h2 className="text-4xl font-bold text-cyan-400 mb-8 text-center">

              {isSignup ? "Create Account" : "Patient Login"}

            </h2>
            {isSignup && (
              <div className="mb-6">

                <label className="block text-gray-300 mb-2">
                  Full Name
                </label>

                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#1E293B] border border-white/10 rounded-2xl px-5 py-4 outline-none focus:border-cyan-400 text-white"
                />

              </div>
            )}



            {/* Email */}
            <div className="mb-6">

              <label className="block text-gray-300 mb-2">
                Email Address
              </label>

              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) =>
                  setEmail(e.target.value)
                }
                className="w-full bg-[#1E293B] border border-white/10 rounded-2xl px-5 py-4 outline-none focus:border-cyan-400 text-white"
              />

            </div>

            {/* Password */}
            <div className="mb-6">

              <label className="block text-gray-300 mb-2">
                Password
              </label>

              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                className="w-full bg-[#1E293B] border border-white/10 rounded-2xl px-5 py-4 outline-none focus:border-cyan-400 text-white"
              />

            </div>

            {/* Button */}
            <button
              onClick={handleAuth}
              className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:scale-[1.01] transition-all duration-300 rounded-2xl py-5 text-xl font-bold shadow-2xl mb-6"
            >

              {isSignup ? "Create Account" : "Login"}

            </button>

            {/* Toggle */}
            <div className="text-center">

              <button
                onClick={() =>
                  setIsSignup(!isSignup)
                }
                className="text-cyan-400 hover:text-cyan-300 transition-all"
              >

                {isSignup
                  ? "Already have an account? Login"
                  : "New patient? Create account"}

              </button>

            </div>

          </div>

        ) : (

          /* DASHBOARD */

          <div className="grid lg:grid-cols-2 gap-8">

            {/* LEFT PANEL */}
            <div className="bg-[#0B1120]/80 border border-white/10 rounded-[35px] p-8 shadow-2xl">

              <div className="flex items-center justify-between mb-8">

                <h2 className="text-3xl font-bold text-cyan-400">
                  Appointment Booking
                </h2>

                <button
                  onClick={handleLogout}
                  className="bg-red-500/20 border border-red-500/20 px-4 py-2 rounded-full text-red-400 hover:bg-red-500/30 transition-all"
                >
                  Logout
                </button>

              </div>

              {/* User */}
              <div className="bg-[#1E293B] rounded-2xl p-5 mb-8">

                <p className="text-gray-400 mb-1">
                  Patient Name
                </p>

                <h3 className="text-2xl font-bold">
                  {patientName || "Patient"}
                </h3>

                <p className="text-gray-400 mt-2">
                  {user.email}
                </p>

              </div>

              {/* Doctors */}
              <div className="mb-8">

                <label className="block text-gray-300 mb-4">
                  Select Doctor
                </label>

                <div className="space-y-4">

                  {doctors.map((doc) => (

                    <button
                      key={doc.name}
                      onClick={() =>
                        setDoctor(doc.name)
                      }
                      className={`w-full rounded-2xl p-5 text-left transition-all duration-300 border ${doctor === doc.name
                        ? "bg-cyan-500/20 border-cyan-400"
                        : "bg-[#1E293B] border-white/10 hover:border-cyan-400/40"
                        }`}
                    >

                      <h3 className="text-xl font-bold">
                        {doc.name}
                      </h3>

                      <p className="text-gray-400">
                        {doc.specialization}
                      </p>

                      <p className="text-cyan-400 text-sm mt-2">
                        Avg Consultation: {doc.avgTime}
                      </p>

                    </button>

                  ))}

                </div>

              </div>

              {/* Date */}
              <div className="mb-8">

                <label className="block text-gray-300 mb-2">
                  Appointment Date
                </label>

                <input
                  type="date"
                  value={date}
                  onChange={(e) =>
                    setDate(e.target.value)
                  }
                  className="w-full bg-[#1E293B] border border-white/10 rounded-2xl px-5 py-4 outline-none focus:border-cyan-400 text-white"
                />

              </div>

              {/* Book Button */}
              <button
                onClick={handleBooking}
                className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:scale-[1.01] transition-all duration-300 rounded-2xl py-5 text-xl font-bold shadow-2xl"
              >
                Confirm Appointment
              </button>

            </div>

            
            {/* RIGHT PANEL */}
            <div className="space-y-8">

              {/* Smart Appointment Tracker */}
              <div className="bg-[#0B1120]/80 border border-white/10 rounded-[35px] p-8 shadow-2xl">

                <div className="flex items-center justify-between mb-8">

                  <div>

                    <h2 className="text-3xl font-bold text-cyan-400">
                      Smart Appointment Tracker
                    </h2>

                    <p className="text-gray-400 mt-2">
                      Real-time queue monitoring and intelligent tracking.
                    </p>
                    {isPaused && (

                      <div className="mt-4 bg-red-500/20 border border-red-500 rounded-2xl p-4">

                        <h3 className="text-red-400 font-bold text-lg">
                          🚫 Queue Paused
                        </h3>

                        <p className="text-gray-300 mt-1">
                          {queueMessage}
                        </p>

                      </div>

                    )}

                  </div>

                  <div className="flex items-center gap-2">

                    <div className="w-3 h-3 bg-cyan-400 rounded-full animate-pulse"></div>

                    <span className="text-gray-400">
                      LIVE
                    </span>


                    {isPaused
                      ? "Queue Temporarily Paused"
                      : doctorDelay > 0 && (
                        <div className="mt-2 text-red-400 text-sm font-semibold">
                          Doctor Delay Active
                        </div>
                      )}


                  </div>

                </div>

                {!bookingSuccess && !existingAppointment ? (

                  <div className="bg-[#1E293B] rounded-2xl p-8 text-center text-gray-400">
                    No active appointment yet.
                  </div>

                ) : (

                  <div className="space-y-5">

                    {/* Current Consultation */}
                    <div className="bg-cyan-500/10 border border-cyan-400 rounded-3xl p-6">

                      <p className="text-cyan-300 text-sm mb-2">
                        CURRENT CONSULTATION
                      </p>

                      <h3 className="text-4xl font-bold mb-2">
                        #{currentToken}
                      </h3>

                      <p className="text-gray-300">
                        Queue progressing normally
                      </p>

                    </div>

                    {/* Your Token */}
                    <div className="bg-[#1E293B] rounded-2xl p-5 flex justify-between items-center">

                      <div>

                        <p className="text-gray-400 text-sm">
                          Your Token
                        </p>

                        <h3 className="text-2xl font-bold mt-1">
                          #{tokenNumber || "--"}
                        </h3>

                      </div>

                      <span className="text-cyan-400 font-semibold">
                        Confirmed
                      </span>

                    </div>

                    {/* Doctor */}
                    <div className="bg-[#1E293B] rounded-2xl p-5 flex justify-between items-center">

                      <div>

                        <p className="text-gray-400 text-sm">
                          Doctor
                        </p>

                        <h3 className="text-2xl font-bold mt-1">
                          {doctor}
                        </h3>

                      </div>

                      <span className="text-green-400 font-semibold">
                        Available
                      </span>

                    </div>

                    {/* Appointment Date */}
                    <div className="bg-[#1E293B] rounded-2xl p-5 flex justify-between items-center">

                      <div>

                        <p className="text-gray-400 text-sm">
                          Appointment Date
                        </p>

                        <h3 className="text-2xl font-bold mt-1">
                          {date}
                        </h3>

                      </div>

                      <span className="text-cyan-400 font-semibold">
                        Scheduled
                      </span>

                    </div>

                    {/* Patients Ahead */}
                    <div className="bg-[#1E293B] rounded-2xl p-5 flex justify-between items-center">

                      <div>

                        <p className="text-gray-400 text-sm">
                          Patients Ahead
                        </p>

                        <h3 className="text-2xl font-bold mt-1">
                          {tokenNumber ? patientsAhead : "--"}
                        </h3>

                      </div>

                      <span className="text-yellow-400 font-semibold">
                        Waiting
                      </span>

                    </div>
                    <div className="bg-[#1E293B] rounded-2xl p-5 flex justify-between items-center">

                      <div>
                        <p className="text-gray-400 text-sm">
                          Queue Priority
                        </p>

                        <h3 className="text-2xl font-bold mt-1">
                          {patientsAhead === 0
                            ? "Immediate"
                            : patientsAhead <= 2
                              ? "High"
                              : patientsAhead <= 5
                                ? "Medium"
                                : "Normal"}
                        </h3>
                      </div>

                      <span className="text-cyan-400 font-semibold">
                        Live Analysis
                      </span>

                    </div>

                    {/* Estimated Waiting Time */}
                    <div className="bg-[#1E293B] rounded-2xl p-5 flex justify-between items-center">

                      <div>

                        <p className="text-gray-400 text-sm">
                          Arrival Recommendation
                        </p>

                        <h3 className="text-2xl font-bold mt-1">

                          {estimatedWait <= 5
                            ? "Proceed Now"
                            : estimatedWait <= 20
                              ? "Stay Nearby"
                              : "You Have Time"}

                        </h3>

                      </div>

                      <span className="text-green-400 font-semibold">
                        Smart Guidance
                      </span>

                    </div>
                    <div className="bg-[#1E293B] rounded-2xl p-5 flex justify-between items-center">

                      <div>

                        <p className="text-gray-400 text-sm">
                          Estimated Waiting Time
                        </p>

                        <h3 className="text-2xl font-bold mt-1">
                          {tokenNumber
                            ? estimatedWait <= 0
                              ? "Now"
                              : `${estimatedWait} mins`
                            : "--"}
                        </h3>

                      </div>

                      <span className="text-green-400 font-semibold">
                        Dynamic
                      </span>

                    </div>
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
                        Queue Adjusted
                      </span>

                    </div>

                    {/* Smart Queue Status */}
                    <div className="bg-[#1E293B] rounded-2xl p-5 flex justify-between items-center">

                      <div>

                        <p className="text-gray-400 text-sm">
                          Queue Status
                        </p>

                        <h3 className="text-2xl font-bold mt-1">

                          {doctorDelay > 15
                            ? "Doctor Significantly Delayed"
                            : doctorDelay > 0
                              ? "Doctor Running Behind Schedule"
                              : patientsAhead === 0
                                ? "Proceed To Consultation Room"
                                : patientsAhead === 1
                                  ? "You Are Next"
                                  : patientsAhead <= 3
                                    ? "Please Stay Nearby"
                                    : patientsAhead <= 6
                                      ? "Queue Moving Normally"
                                      : "High Queue Load"}

                        </h3>

                      </div>

                      <span className="text-cyan-400 font-semibold">
                        Smart Tracking
                      </span>

                    </div>

                  </div>

                )}

              </div>

            </div>
          </div>

        )}

      </div>
      <div className="mt-10 text-center text-gray-500 text-sm">
        MediFlow Smart Hospital Queue System • Real-Time Healthcare Operations
      </div>
    </main>
  );
}