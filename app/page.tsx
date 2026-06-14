"use client";

import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-[#050816] text-white overflow-hidden relative">

      {/* Background Glow Effects */}
      <div className="absolute top-[-120px] left-[-120px] w-[300px] h-[300px] bg-cyan-500/20 rounded-full blur-3xl"></div>
      <div className="absolute bottom-[-120px] right-[-120px] w-[300px] h-[300px] bg-blue-500/20 rounded-full blur-3xl"></div>

      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-6 py-10">

      

        {/* Main Card */}
        <div className="bg-[#0B1120]/80 backdrop-blur-xl border border-white/10 rounded-[40px] shadow-2xl max-w-6xl w-full p-10 md:p-16">

          {/* Hero Section */}
          <div className="text-center mb-14">

            <h1 className="text-7xl md:text-8xl font-extrabold mb-6 bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
              MediFlow
            </h1>

            <p className="text-2xl text-gray-300 mb-4">
              Smart Real-Time Hospital Queue System
            </p>

            <p className="text-gray-500 text-lg max-w-3xl mx-auto leading-relaxed">
              Intelligent appointment scheduling, persistent token management,
              real-time queue tracking and smart patient notifications.
            </p>

          </div>

          {/* Main Action Buttons */}
          <div className="grid md:grid-cols-2 gap-8 mb-14">

            <button
              onClick={() => router.push("/patient")}
              className="group relative overflow-hidden bg-gradient-to-br from-blue-600 to-cyan-500 hover:scale-[1.02] transition-all duration-300 rounded-[30px] p-10 shadow-2xl text-left"
            >

              <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>

              <div className="relative z-10">
                <p className="text-cyan-100 text-sm mb-3 tracking-widest">
                  PATIENT ACCESS
                </p>

                <h2 className="text-4xl font-bold mb-4">
                  Patient Portal
                </h2>

                <p className="text-blue-100 text-lg leading-relaxed">
                  Book appointments, monitor queue position, receive real-time notifications and track estimated consultation time.
                </p>
              </div>

            </button>

            <button
              onClick={() => router.push("/doctor")}
              className="group relative overflow-hidden bg-gradient-to-br from-green-600 to-emerald-500 hover:scale-[1.02] transition-all duration-300 rounded-[30px] p-10 shadow-2xl text-left"
            >

              <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>

              <div className="relative z-10">
                <p className="text-green-100 text-sm mb-3 tracking-widest">
                  DOCTOR ACCESS
                </p>

                <h2 className="text-4xl font-bold mb-4">
                  Doctor Portal
                </h2>

                <p className="text-green-100 text-lg leading-relaxed">
                  Manage live queues, handle emergencies, update patient flow and monitor hospital operations in real-time.
                </p>
              </div>

            </button>

          </div>

          

        </div>

      </div>

    </main>
  );
}