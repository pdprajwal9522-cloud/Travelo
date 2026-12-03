import React, { useState, useEffect, useRef } from 'react';
import API from '../api';
import {
  Users,
  Search,
  UserPlus,
  UserCheck,
  Globe,
  Lock,
  MapPin,
  Award,
  MessageSquare,
  Phone,
  X,
  Send,
  Calendar,
  Check,
  CheckCheck,
} from 'lucide-react';

function Explorers() {
  const [users, setUsers] = useState([]);
  const [myId, setMyId] = useState('');
  const [query, setQuery] = useState('');
  const [unreadBySender, setUnreadBySender] = useState({});

  // Lightbox Modals (DP Viewer & Post Viewer)
  const [dpModalUser, setDpModalUser] = useState(null);
  const [postModal, setPostModal] = useState(null);

  // Direct Message & Contact Drawer
  const [chatUser, setChatUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const chatBottomRef = useRef(null);

  const loadExplorersAndUnread = async () => {
    try {
      const [meRes, usersRes, unreadRes] = await Promise.all([
        API.get('/social/me'),
        API.get('/social/users'),
        API.get('/social/unread-messages'),
      ]);
      setMyId(meRes.data._id);
      setUsers(usersRes.data);
      setUnreadBySender(unreadRes.data.bySender || {});
    } catch (err) {
      console.error('Failed to load explorers:', err);
    }
  };

  useEffect(() => {
    loadExplorersAndUnread();
    const unreadTimer = setInterval(async () => {
      try {
        const res = await API.get('/social/unread-messages');
        setUnreadBySender(res.data.bySender || {});
      } catch {
        // Ignore silent poll errors
      }
    }, 3000);
    return () => clearInterval(unreadTimer);
  }, []);

  // Poll active chat every 2.5s to update read receipts (✓ -> ✓✓) live
  useEffect(() => {
    if (!chatUser) return;

    const fetchMessages = async () => {
      try {
        const res = await API.get(`/social/messages/${chatUser._id}`);
        setMessages(res.data);
        // Clear unread badge for this user once opened
        setUnreadBySender((prev) => {
          const updated = { ...prev };
          delete updated[chatUser._id];
          return updated;
        });
      } catch (err) {
        console.warn('Could not load chat history');
      }
    };

    fetchMessages();
    const interval = setInterval(fetchMessages, 2500);
    return () => clearInterval(interval);
  }, [chatUser]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleFollowToggle = async (targetId) => {
    try {
      await API.post(`/social/follow/${targetId}`);
      loadExplorersAndUnread();
    } catch {
      alert('Follow action failed');
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !chatUser) return;
    setSendingMsg(true);
    try {
      const res = await API.post(`/social/messages/${chatUser._id}`, {
        text: newMessage,
      });
      setMessages((prev) => [...prev, res.data]);
      setNewMessage('');
    } catch {
      alert('Failed to send message');
    } finally {
      setSendingMsg(false);
    }
  };

  const getPhoneNumber = (u) => {
    if (u?.phone) return u.phone;
    const match = u?.serviceDetails?.match(/(\+?\d[\d\s-]{8,14}\d)/);
    return match ? match[0].replace(/\s+/g, '') : '';
  };

  const filtered = users.filter(
    (u) =>
      u.name.toLowerCase().includes(query.toLowerCase()) ||
      u.region?.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="min-h-[calc(100vh-61px)] w-full overflow-y-auto bg-slate-950 text-white p-6 pb-24 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Header & Search */}
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div>
            <h1 className="text-2xl font-black text-amber-400 flex items-center gap-2">
              <Users className="w-6 h-6" />
              <span>Travelo Explorers & Local Guides</span>
            </h1>
            <p className="text-xs text-slate-400">
              Click any profile photo or travel post to inspect, or message & call explorers directly
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by name or region..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Explorer Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((u) => {
            const amFollowing = u.followers?.includes(myId);
            const isPublic = !u.isPrivateAccount;
            const visitedCount = u.visitedPlaces?.length || 0;
            const contactPhone = getPhoneNumber(u);
            const userUnread = unreadBySender[u._id] || 0;

            return (
              <div
                key={u._id}
                className={`bg-slate-900 border rounded-2xl p-5 space-y-4 flex flex-col justify-between transition ${
                  userUnread > 0 ? 'border-amber-500/70 shadow-lg shadow-amber-500/5' : 'border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center space-x-3.5">
                      {/* Clickable DP Avatar */}
                      <button
                        type="button"
                        onClick={() => setDpModalUser(u)}
                        className="relative group shrink-0 focus:outline-none"
                        title="Click to view full profile photo"
                      >
                        {u.profilePhoto ? (
                          <img
                            src={u.profilePhoto}
                            alt={u.name}
                            className="w-14 h-14 rounded-full object-cover border-2 border-amber-500 group-hover:scale-105 transition"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-full bg-amber-500/20 text-amber-400 font-black flex items-center justify-center text-lg border border-amber-500/30 group-hover:scale-105 transition">
                            {u.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        {userUnread > 0 && (
                          <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center border-2 border-slate-900">
                            {userUnread}
                          </span>
                        )}
                      </button>

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3
                            onClick={() => setDpModalUser(u)}
                            className="font-bold text-base text-white hover:text-amber-400 cursor-pointer"
                          >
                            {u.name}
                          </h3>
                          <span className="text-[10px] uppercase bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full font-bold">
                            {u.role?.replace('_', ' / ') || 'Explorer'}
                          </span>
                          {isPublic ? (
                            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Globe className="w-2.5 h-2.5" /> Public
                            </span>
                          ) : (
                            <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Lock className="w-2.5 h-2.5" /> Private
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-300 mt-1">{u.bio}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          📍 {u.region || 'Karnataka'} •{' '}
                          <Award className="w-3 h-3 inline text-amber-400" /> {visitedCount} Places Verified
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleFollowToggle(u._id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition ${
                        amFollowing
                          ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                          : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                      }`}
                    >
                      {amFollowing ? (
                        <><UserCheck className="w-3.5 h-3.5" /> Following</>
                      ) : (
                        <><UserPlus className="w-3.5 h-3.5" /> Follow</>
                      )}
                    </button>
                  </div>

                  {/* Contact & Message Action Bar */}
                  <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-800/80">
                    <button
                      onClick={() => setChatUser(u)}
                      className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition relative"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                      <span>Message</span>
                      {userUnread > 0 && (
                        <span className="bg-rose-600 text-white text-[10px] font-black px-1.5 py-0.2 rounded-full">
                          {userUnread} new
                        </span>
                      )}
                    </button>

                    {contactPhone ? (
                      <a
                        href={`tel:${contactPhone}`}
                        className="flex-1 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-600/40 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Call ({contactPhone})</span>
                      </a>
                    ) : (
                      <button
                        onClick={() => setChatUser(u)}
                        className="flex-1 bg-slate-950 text-slate-400 border border-slate-800 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Request Contact</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Clickable Explored Places & Travel Posts */}
                {(isPublic || amFollowing) && visitedCount > 0 && (
                  <div className="pt-3 border-t border-slate-800 space-y-2.5">
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Recent Verified Places & Travel Posts (Click to View)
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {u.visitedPlaces.slice(-2).map((vp, i) => (
                        <div
                          key={i}
                          onClick={() => setPostModal({ user: u, post: vp })}
                          className="bg-slate-950 border border-slate-800 hover:border-amber-500/50 rounded-xl overflow-hidden text-xs cursor-pointer group transition"
                        >
                          {vp.imageUrl && (
                            <img
                              src={vp.imageUrl}
                              alt={vp.placeName}
                              className="w-full h-24 object-cover group-hover:scale-105 transition duration-300"
                            />
                          )}
                          <div className="p-2">
                            <p className="font-bold text-emerald-400 flex items-center gap-1 truncate">
                              <MapPin className="w-3 h-3 shrink-0" /> {vp.placeName}
                            </p>
                            {vp.caption && (
                              <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                                {vp.caption}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 1. FULL-SIZE PROFILE PHOTO (DP) MODAL */}
      {dpModalUser && (
        <div
          onClick={() => setDpModalUser(null)}
          className="fixed inset-0 z-[1000] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-slate-700 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl"
          >
            <div className="relative bg-slate-950 flex items-center justify-center p-6">
              <button
                onClick={() => setDpModalUser(null)}
                className="absolute top-4 right-4 bg-slate-800 hover:bg-slate-700 text-white p-2 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>

              {dpModalUser.profilePhoto ? (
                <img
                  src={dpModalUser.profilePhoto}
                  alt={dpModalUser.name}
                  className="w-56 h-56 rounded-full object-cover border-4 border-amber-500 shadow-2xl"
                />
              ) : (
                <div className="w-48 h-48 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-6xl font-black text-slate-950">
                  {dpModalUser.name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            <div className="p-6 text-center space-y-3">
              <div>
                <h2 className="text-xl font-black text-white">{dpModalUser.name}</h2>
                <span className="text-[11px] uppercase bg-amber-500/20 text-amber-300 px-3 py-0.5 rounded-full font-bold inline-block mt-1">
                  {dpModalUser.role?.replace('_', ' / ') || 'Explorer'} • {dpModalUser.region || 'Karnataka'}
                </span>
              </div>

              <p className="text-xs text-slate-300">{dpModalUser.bio}</p>

              {dpModalUser.serviceDetails && (
                <p className="text-xs bg-slate-950 border border-slate-800 py-2 px-3 rounded-xl text-amber-300">
                  {dpModalUser.serviceDetails}
                </p>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => {
                    const target = dpModalUser;
                    setDpModalUser(null);
                    setChatUser(target);
                  }}
                  className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
                >
                  <MessageSquare className="w-4 h-4" /> Send Message
                </button>
                {getPhoneNumber(dpModalUser) && (
                  <a
                    href={`tel:${getPhoneNumber(dpModalUser)}`}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
                  >
                    <Phone className="w-4 h-4" /> Call Now
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. FULL-SIZE TRAVEL POST LIGHTBOX MODAL */}
      {postModal && (
        <div
          onClick={() => setPostModal(null)}
          className="fixed inset-0 z-[1000] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-slate-700 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                {postModal.user.profilePhoto ? (
                  <img
                    src={postModal.user.profilePhoto}
                    alt={postModal.user.name}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-amber-500 text-slate-950 font-black flex items-center justify-center text-xs">
                    {postModal.user.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="font-bold text-xs text-white">{postModal.user.name}</p>
                  <p className="text-[11px] text-emerald-400 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {postModal.post.placeName}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setPostModal(null)}
                className="bg-slate-800 hover:bg-slate-700 text-white p-1.5 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {postModal.post.imageUrl ? (
              <img
                src={postModal.post.imageUrl}
                alt={postModal.post.placeName}
                className="w-full max-h-[60vh] object-contain bg-black"
              />
            ) : (
              <div className="h-48 bg-slate-950 flex flex-col items-center justify-center text-slate-400 text-xs">
                <MapPin className="w-8 h-8 text-emerald-400 mb-2" />
                <span>GPS-Verified Check-in at {postModal.post.placeName}</span>
              </div>
            )}

            <div className="p-5 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="bg-emerald-500/10 text-emerald-300 px-2.5 py-0.5 rounded-full font-semibold">
                  ✓ GPS Verified Exploration
                </span>
                {postModal.post.dateVisited && (
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(postModal.post.dateVisited).toLocaleDateString()}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-200 pt-1">
                {postModal.post.caption || `Explored ${postModal.post.placeName} in Karnataka.`}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 3. DIRECT MESSAGE & CALL CHAT MODAL (WITH ✓ / ✓✓ READ RECEIPTS) */}
      {chatUser && (
        <div
          onClick={() => setChatUser(null)}
          className="fixed inset-0 z-[1000] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-slate-700 rounded-3xl max-w-md w-full h-[520px] flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Chat Header */}
            <div className="bg-slate-950 px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {chatUser.profilePhoto ? (
                  <img
                    src={chatUser.profilePhoto}
                    alt={chatUser.name}
                    className="w-10 h-10 rounded-full object-cover border border-amber-500"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-amber-500 text-slate-950 font-black flex items-center justify-center text-sm">
                    {chatUser.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h3 className="font-bold text-sm text-white">{chatUser.name}</h3>
                  <p className="text-[11px] text-slate-400">
                    {chatUser.role?.replace('_', ' / ')} • {chatUser.region || 'Karnataka'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {getPhoneNumber(chatUser) && (
                  <a
                    href={`tel:${getPhoneNumber(chatUser)}`}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white p-2 rounded-full transition"
                    title={`Call ${getPhoneNumber(chatUser)}`}
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                )}
                <button
                  onClick={() => setChatUser(null)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 p-2 rounded-full"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Contact Info Strip */}
            {(chatUser.phone || chatUser.serviceDetails || chatUser.email) && (
              <div className="bg-slate-900/90 border-b border-slate-800 px-4 py-2 text-[11px] text-slate-300 flex flex-wrap gap-3 justify-between">
                <span>📧 {chatUser.email}</span>
                {getPhoneNumber(chatUser) && (
                  <a href={`tel:${getPhoneNumber(chatUser)}`} className="text-emerald-400 font-bold">
                    📞 {getPhoneNumber(chatUser)}
                  </a>
                )}
              </div>
            )}

            {/* Messages Thread */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 text-xs">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center px-6">
                  <MessageSquare className="w-8 h-8 mb-2 text-slate-600" />
                  <p>Start a conversation with {chatUser.name} about routes, local guidance, or rides.</p>
                </div>
              ) : (
                messages.map((m) => {
                  const isMine = m.sender === myId;
                  return (
                    <div
                      key={m._id}
                      className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[78%] px-3.5 py-2.5 rounded-2xl ${
                          isMine
                            ? 'bg-amber-500 text-slate-950 font-medium rounded-br-none'
                            : 'bg-slate-800 text-white rounded-bl-none'
                        }`}
                      >
                        <p>{m.text}</p>
                        <div
                          className={`flex items-center justify-end gap-1 text-[9px] mt-1 ${
                            isMine ? 'text-slate-800' : 'text-slate-400'
                          }`}
                        >
                          <span>
                            {new Date(m.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>

                          {/* Single Tick (Unseen) vs Blue Double Tick (Seen) */}
                          {isMine &&
                            (m.seen ? (
                              <CheckCheck className="w-3.5 h-3.5 text-blue-700" title="Seen" />
                            ) : (
                              <Check className="w-3.5 h-3.5 text-slate-700" title="Sent (Not seen yet)" />
                            ))}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatBottomRef} />
            </div>

            {/* Send Message Input */}
            <form
              onSubmit={handleSendMessage}
              className="p-3 bg-slate-950 border-t border-slate-800 flex items-center gap-2"
            >
              <input
                type="text"
                placeholder={`Message ${chatUser.name}...`}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                disabled={sendingMsg}
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold p-2.5 rounded-xl transition disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Explorers;