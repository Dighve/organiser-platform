import { ArrowLeft, Users, Repeat, CalendarPlus, MessageCircle, Mountain } from 'lucide-react'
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
              Find where you belong.
            </p>
          </div>
        </div>

        {/* What Joinzo is */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 mb-4 sm:mb-6 shadow-lg border-2 border-purple-100">
          <h2 className="text-base sm:text-2xl font-bold text-gray-900 mb-3 flex items-center gap-2">
            <Users className="h-4 w-4 sm:h-6 sm:w-6 text-purple-600" />
            A home for your group, not just your next event
          </h2>
          <p className="text-gray-700 text-sm sm:text-base leading-relaxed">
            Most platforms sell tickets to a single event. Joinzo is built around the group itself — the
            same people, meeting again and again, for years. Events are the heartbeat that keeps a group
            alive, but the group is the product: its members, its hosts, its calendar, and its history.
          </p>
        </div>

        {/* What you get */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 mb-4 sm:mb-6 shadow-lg border-2 border-purple-100">
          <h2 className="text-base sm:text-2xl font-bold text-gray-900 mb-3 sm:mb-4">
            What you get
          </h2>

          <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="flex flex-col items-start gap-2 p-3 sm:p-4 rounded-xl bg-purple-50">
              <Repeat className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
              <p className="font-semibold text-gray-900 text-sm sm:text-base">The same faces, every week</p>
              <p className="text-gray-600 text-xs sm:text-sm">Check your Event History and see every group you've joined in My Groups — a reason to come back next week, not just a one-off ticket.</p>
            </div>
            <div className="flex flex-col items-start gap-2 p-3 sm:p-4 rounded-xl bg-pink-50">
              <CalendarPlus className="h-5 w-5 sm:h-6 sm:w-6 text-pink-600" />
              <p className="font-semibold text-gray-900 text-sm sm:text-base">Everything in one place</p>
              <p className="text-gray-600 text-xs sm:text-sm">Members, roles, a calendar of meetups, and attendance — without stitching together WhatsApp, spreadsheets, and ticketing tools.</p>
            </div>
            <div className="flex flex-col items-start gap-2 p-3 sm:p-4 rounded-xl bg-orange-50">
              <Users className="h-5 w-5 sm:h-6 sm:w-6 text-orange-600" />
              <p className="font-semibold text-gray-900 text-sm sm:text-base">A group that outlives one organiser</p>
              <p className="text-gray-600 text-xs sm:text-sm">Bring in co-hosts to share the load, so the group keeps running even when one person can't make it.</p>
            </div>
            <div className="flex flex-col items-start gap-2 p-3 sm:p-4 rounded-xl bg-purple-50">
              <MessageCircle className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
              <p className="font-semibold text-gray-900 text-sm sm:text-base">Talk to your group</p>
              <p className="text-gray-600 text-xs sm:text-sm">Comments on every meetup, and contact numbers to reach members directly — no need for a separate chat app.</p>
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
            Joinzo started with hiking and outdoor groups in London — the ones that meet most weekends, year
            after year, often run on Meetup today. That's where we're going deep before we go wide.
          </p>
        </div>
      </div>
    </div>
  )
}
