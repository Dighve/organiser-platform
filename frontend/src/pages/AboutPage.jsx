import { ArrowLeft, CalendarPlus, Users, MessageCircle, Share2, Mountain, ShieldCheck } from 'lucide-react'
import { useSmartBack } from '../hooks/useSmartBack'

export default function AboutPage() {
  const goBack = useSmartBack('/')

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-purple-50/30 to-pink-50/30 py-6 sm:py-8">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-5 sm:mb-8">
          <button
            onClick={goBack}
            className="mb-3 sm:mb-4 flex items-center gap-2 text-purple-600 hover:text-purple-800 font-semibold transition-colors text-sm sm:text-base"
          >
            <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
            Back
          </button>
          <div>
            <h1 className="text-xl sm:text-4xl font-extrabold bg-gradient-to-r from-purple-600 via-pink-600 to-orange-500 bg-clip-text text-transparent mb-1 sm:mb-3">
              About Joinzo
            </h1>
            <p className="text-gray-600 text-xs sm:text-lg">
              The event creation platform
            </p>
          </div>
        </div>

        {/* Simple by design */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 mb-4 sm:mb-6 shadow-lg border-2 border-purple-100">
          <h2 className="text-base sm:text-2xl font-bold text-gray-900 mb-3 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 sm:h-6 sm:w-6 text-purple-600" />
            Simple by design
          </h2>
          <p className="text-gray-700 text-sm sm:text-base leading-relaxed">
            Joinzo is standalone and focused on one job: event creation. No social feed, no heavy profile
            to fill out, and we don't track your activity the way social media platforms do. Just a simple
            way to create an event and manage the people coming to it — nothing else.
          </p>
        </div>

        {/* What we do */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 mb-4 sm:mb-6 shadow-lg border-2 border-purple-100">
          <h2 className="text-base sm:text-2xl font-bold text-gray-900 mb-3 sm:mb-4">
            What Joinzo does
          </h2>
          <p className="text-gray-700 text-sm sm:text-base leading-relaxed mb-4">
            Joinzo handles the logistics of running an event, so organisers can focus on the event itself.
            Create it, publish it, and manage who's coming — all in one place. Start a group and members
            can stick around for the long run, joining future events without signing up from scratch each time.
          </p>

          <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="flex flex-col items-start gap-2 p-3 sm:p-4 rounded-xl bg-purple-50">
              <CalendarPlus className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
              <p className="font-semibold text-gray-900 text-sm sm:text-base">Create</p>
              <p className="text-gray-600 text-xs sm:text-sm">Set the details once and publish an event in minutes.</p>
            </div>
            <div className="flex flex-col items-start gap-2 p-3 sm:p-4 rounded-xl bg-pink-50">
              <Users className="h-5 w-5 sm:h-6 sm:w-6 text-pink-600" />
              <p className="font-semibold text-gray-900 text-sm sm:text-base">Manage</p>
              <p className="text-gray-600 text-xs sm:text-sm">Track who's joined, waitlists, and attendance in real time — plus long-term group membership for repeat events.</p>
            </div>
            <div className="flex flex-col items-start gap-2 p-3 sm:p-4 rounded-xl bg-orange-50">
              <Share2 className="h-5 w-5 sm:h-6 sm:w-6 text-orange-600" />
              <p className="font-semibold text-gray-900 text-sm sm:text-base">Share</p>
              <p className="text-gray-600 text-xs sm:text-sm">Generate a ready-to-post flyer for your event in one tap.</p>
            </div>
            <div className="flex flex-col items-start gap-2 p-3 sm:p-4 rounded-xl bg-purple-50">
              <MessageCircle className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
              <p className="font-semibold text-gray-900 text-sm sm:text-base">Stay flexible</p>
              <p className="text-gray-600 text-xs sm:text-sm">Keep talking to your group however you already do — WhatsApp, Telegram, email, wherever works.</p>
            </div>
          </div>
        </div>

        {/* Where we started */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-lg border-2 border-purple-100">
          <h2 className="text-base sm:text-2xl font-bold text-gray-900 mb-3 flex items-center gap-2">
            <Mountain className="h-4 w-4 sm:h-6 sm:w-6 text-purple-600" />
            Where we started
          </h2>
          <p className="text-gray-700 text-sm sm:text-base leading-relaxed">
            Joinzo began with day hikes from London — connecting people with organised group hikes to the
            Surrey Hills, Chilterns, South Downs, and beyond. That's still what you'll find here today.
          </p>
        </div>
      </div>
    </div>
  )
}
