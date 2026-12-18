import { Link } from 'react-router-dom';
import { Play, Code, Users, ShieldCheck, Video, MessageCircle } from 'lucide-react';

export default function Landing() {
  return (
    <div className="min-h-screen bg-gray-50">
      <section className="relative overflow-hidden bg-brand-50 py-20 lg:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-brand-100 text-brand-700 text-sm font-medium mb-8">
              <span className="relative -top-[1px] h-2 w-2 rounded-full bg-green-500"></span>
              Live collaborative learning
            </div>
            <h1 className="text-5xl lg:text-7xl font-bold text-gray-900 tracking-tight mb-6">
              Learn through real-time<br />
              <span className="text-brand-600">one-on-one mentorship</span>
            </h1>
            <p className="text-lg text-gray-600 mb-10 max-w-2xl mx-auto">
              Connect with expert mentors, write code together in a live collaborative editor,
              and chat over WebRTC video — all in one professional session room.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/register" className="btn-primary px-8 py-3 text-base">Start learning</Link>
              <Link to="/register" className="btn-outline px-8 py-3 text-base">Become a mentor</Link>
            </div>
          </div>
        </div>

        <div className="absolute inset-0 -z-10">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -skew-y-12 bg-brand-100/30"></div>
        </div>
      </section>

      <section className="py-20 border-y border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Everything you need for mentorship</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">Real-time collaboration, video, and session management built for students and mentors.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard icon={<Code className="w-6 h-6 text-brand-600" />} title="Collaborative Code Editor" description="Write and edit code together with your mentor using Monaco Editor powered by Yjs CRDT. Changes sync instantly." />
            <FeatureCard icon={<Video className="w-6 h-6 text-brand-600" />} title="WebRTC Video Conferencing" description="Face-to-face mentoring with real-time video and audio. Control your camera and microphone during sessions." />
            <FeatureCard icon={<MessageCircle className="w-6 h-6 text-brand-600" />} title="Real-time Chat" description="Send messages, share code snippets, and keep a persistent chat history for every session." />
          </div>
        </div>
      </section>

      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 md:p-12 text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Ready to start mentoring?</h2>
            <p className="text-gray-600 mb-8">Join thousands of students learning from expert mentors in real-time collaborative sessions.</p>
            <Link to="/register" className="btn-primary px-8 py-3">Create your account</Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function FeatureCard({ icon, title, description }) {
  return (
    <div className="p-6 rounded-xl border border-gray-200 bg-gray-50 hover:shadow-md transition-shadow">
      <div className="w-10 h-10 rounded-lg bg-brand-100 flex items-center justify-center mb-4 text-brand-600">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-sm text-gray-600 leading-relaxed">{description}</p>
    </div>
  );
}
