import React, { useState, useEffect, useRef } from 'react';
import API from '../api';
import {
  Globe,
  Lock,
  Edit3,
  Save,
  Award,
  MapPin,
  Camera,
  Image as ImageIcon,
  MessageSquare,
  Send,
  Phone,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

// Automatically resize & compress uploaded images
function compressImage(file, maxWidth = 800, quality = 0.75) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function Profile() {
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [postingPlaceId, setPostingPlaceId] = useState(null);
  const [postForm, setPostForm] = useState({ imageUrl: '', caption: '' });
  const [savingStatus, setSavingStatus] = useState('');

  // Profile Inbox & Chat States (Enclosed by default until clicked)
  const [isInboxOpen, setIsInboxOpen] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [activeChatUser, setActiveChatUser] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // Scoped inner-container scroll ref (prevents page-level scroll hijacking)
  const chatContainerRef = useRef(null);
  const prevMsgCountRef = useRef(0);

  const [form, setForm] = useState({
    name: '',
    bio: '',
    role: 'explorer',
    phone: '',
    serviceDetails: '',
    region: '',
    profilePhoto: '',
  });

  const loadProfile = async () => {
    try {
      const res = await API.get('/social/me');
      setProfile(res.data);
      setForm({
        name: res.data.name || '',
        bio: res.data.bio || '',
        role: res.data.role || 'explorer',
        phone: res.data.phone || '',
        serviceDetails: res.data.serviceDetails || '',
        region: res.data.region || '',
        profilePhoto: res.data.profilePhoto || '',
      });
    } catch (err) {
      console.error('Failed to load profile:', err);
    }
  };

  const loadConversations = async () => {
    try {
      const res = await API.get('/social/conversations');
      setConversations(res.data);
    } catch (err) {
      console.warn('Could not load inbox conversations');
    }
  };

  useEffect(() => {
    loadProfile();
    loadConversations();
    const inboxPoll = setInterval(loadConversations, 4000);
    return () => clearInterval(inboxPoll);
  }, []);

  // Poll active conversation messages ONLY when inbox is open and a user is clicked
  useEffect(() => {
    if (!isInboxOpen || !activeChatUser) return;

    const fetchThread = async () => {
      try {
        const res = await API.get(`/social/messages/${activeChatUser._id}`);
        setChatMessages(res.data);
        setConversations((prev) =>
          prev.map((c) =>
            c.user._id === activeChatUser._id ? { ...c, unreadCount: 0 } : c
          )
        );
      } catch (err) {
        console.warn('Could not load thread');
      }
    };

    fetchThread();
    const threadPoll = setInterval(fetchThread, 2500);
    return () => clearInterval(threadPoll);
  }, [isInboxOpen, activeChatUser]);

  // Only scroll the inner chat container when new messages actually arrive
  useEffect(() => {
    if (chatMessages.length > prevMsgCountRef.current && chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
    prevMsgCountRef.current = chatMessages.length;
  }, [chatMessages]);

  const handleToggleInbox = () => {
    setIsInboxOpen((prev) => {
      const nextState = !prev;
      if (!nextState) {
        setActiveChatUser(null);
        prevMsgCountRef.current = 0;
      }
      return nextState;
    });
  };

  const handleSelectConversation = (user) => {
    prevMsgCountRef.current = 0;
    setActiveChatUser(user);
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !activeChatUser) return;
    setSendingReply(true);
    try {
      const res = await API.post(`/social/messages/${activeChatUser._id}`, {
        text: replyText,
      });
      setChatMessages((prev) => [...prev, res.data]);
      setReplyText('');
      loadConversations();
    } catch {
      alert('Failed to send reply');
    } finally {
      setSendingReply(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSavingStatus('Uploading photo...');
    try {
      const compressed = await compressImage(file, 400, 0.8);
      const updatedForm = { ...form, profilePhoto: compressed };
      setForm(updatedForm);
      const res = await API.put('/social/profile', updatedForm);
      setProfile(res.data);
      setSavingStatus('');
    } catch {
      setSavingStatus('');
      alert('Photo upload failed.');
    }
  };

  const handlePostPhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImage(file, 800, 0.75);
    setPostForm((prev) => ({ ...prev, imageUrl: compressed }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await API.put('/social/profile', form);
      setProfile(res.data);
      setEditing(false);
    } catch {
      alert('Could not save profile changes.');
    }
  };

  const handleTogglePrivacy = async () => {
    try {
      const res = await API.put('/social/privacy');
      setProfile((prev) => ({ ...prev, isPrivateAccount: res.data.isPrivateAccount }));
    } catch {
      alert('Failed to toggle privacy.');
    }
  };

  const handlePublishPost = async (e) => {
    e.preventDefault();
    if (!postingPlaceId) return;
    try {
      await API.put(`/social/visited-places/${postingPlaceId}/post`, postForm);
      setPostingPlaceId(null);
      setPostForm({ imageUrl: '', caption: '' });
      await loadProfile();
    } catch {
      alert('Failed to publish post.');
    }
  };

  const getPhoneNumber = (u) => {
    if (u?.phone) return u.phone;
    const match = u?.serviceDetails?.match(/(\+?\d[\d\s-]{8,14}\d)/);
    return match ? match[0].replace(/\s+/g, '') : '';
  };

  if (!profile) {
    return <div className="p-8 text-center text-slate-400 text-sm">Loading profile...</div>;
  }

  const count = profile.visitedPlaces?.length || 0;
  const isPublic = !profile.isPrivateAccount;
  const totalUnread = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

  const badges = [
    { title: 'Village Scout', req: 1, desc: '1+ GPS-verified place', unlocked: count >= 1 },
    { title: 'District Explorer', req: 5, desc: '5+ GPS-verified places', unlocked: count >= 5 },
    { title: 'Karnataka Guide', req: 15, desc: '15+ GPS-verified places', unlocked: count >= 15 },
    { title: 'State Legend', req: 30, desc: '30+ GPS-verified places', unlocked: count >= 30 },
  ];

  return (
    <div className="h-[calc(100vh-61px)] w-full overflow-y-auto bg-slate-950 text-white p-6 pb-28 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Main Profile Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
            <div className="flex items-center space-x-5">
              <label className="relative group cursor-pointer shrink-0" title="Click to change profile photo">
                {profile.profilePhoto ? (
                  <img
                    src={profile.profilePhoto}
                    alt={profile.name}
                    className="w-20 h-20 rounded-full object-cover border-2 border-amber-500 shadow-lg"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-3xl font-black text-slate-950 shadow-lg">
                    {profile.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="absolute bottom-0 right-0 bg-slate-900 border border-slate-700 p-1.5 rounded-full text-amber-400 group-hover:bg-amber-500 group-hover:text-slate-950 transition">
                  <Camera className="w-3.5 h-3.5" />
                </div>
                <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
              </label>

              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl font-extrabold">{profile.name}</h1>
                  <span className="text-[11px] uppercase bg-amber-500/20 text-amber-300 px-2.5 py-0.5 rounded-full font-bold">
                    {profile.role.replace('_', ' / ')}
                  </span>
                  {savingStatus && (
                    <span className="text-[11px] text-emerald-400 animate-pulse">{savingStatus}</span>
                  )}
                </div>
                <p className="text-xs text-slate-300 mt-1">{profile.bio}</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  📍 Region: <strong className="text-slate-200">{profile.region || 'Karnataka'}</strong>
                  {profile.serviceDetails && ` • ${profile.serviceDetails}`}
                </p>
                <div className="flex gap-5 mt-3 text-xs">
                  <span><strong className="text-white">{count}</strong> GPS Verified</span>
                  <span><strong className="text-white">{profile.followers?.length || 0}</strong> Followers</span>
                  <span><strong className="text-white">{profile.following?.length || 0}</strong> Following</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 w-full sm:w-auto">
              <button
                onClick={() => setEditing(!editing)}
                className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                <span>{editing ? 'Cancel Edit' : 'Edit Profile & Photo'}</span>
              </button>

              <button
                onClick={handleTogglePrivacy}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                  isPublic
                    ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-600/40'
                    : 'bg-rose-600/20 text-rose-300 border border-rose-600/40'
                }`}
              >
                {isPublic ? <><Globe className="w-3.5 h-3.5" /> Public on Map</> : <><Lock className="w-3.5 h-3.5" /> Private Account</>}
              </button>
            </div>
          </div>

          {/* Edit Form */}
          {editing && (
            <form onSubmit={handleSaveProfile} className="bg-slate-950 border border-slate-800 p-4 rounded-xl grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2 flex items-center gap-4">
                <label className="bg-slate-800 hover:bg-slate-700 px-3.5 py-2 rounded-lg cursor-pointer font-bold flex items-center gap-2 text-amber-400">
                  <Camera className="w-4 h-4" />
                  <span>Choose New Profile Photo</span>
                  <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
                </label>
                {form.profilePhoto && <span className="text-emerald-400 text-[11px]">✓ Photo updated</span>}
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Full Name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full bg-slate-900 border border-slate-700 p-2 rounded-lg text-white" required />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Home Town / Operating Region</label>
                <input value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} className="w-full bg-slate-900 border border-slate-700 p-2 rounded-lg text-white" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-slate-400 block mb-1">Bio</label>
                <input value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="w-full bg-slate-900 border border-slate-700 p-2 rounded-lg text-white" />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Account Role</label>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full bg-slate-900 border border-slate-700 p-2 rounded-lg text-white">
                  <option value="explorer">Traveler / Explorer</option>
                  <option value="guide">Local Tourist Guide</option>
                  <option value="cab_auto">Registered Cab / Auto Owner</option>
                  <option value="mechanic">Garage Mechanic / Puncture Shop</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Contact & Vehicle/Shop Info</label>
                <input value={form.serviceDetails} onChange={(e) => setForm({ ...form, serviceDetails: e.target.value })} className="w-full bg-slate-900 border border-slate-700 p-2 rounded-lg text-white" />
              </div>
              <button type="submit" className="sm:col-span-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2 rounded-lg flex items-center justify-center gap-1.5">
                <Save className="w-4 h-4" />
                <span>Save Profile Changes</span>
              </button>
            </form>
          )}
        </div>

        {/* COLLAPSIBLE DIRECT MESSAGES & INBOX SECTION (Enclosed until clicked) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={handleToggleInbox}
            className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-800/40 transition text-left"
          >
            <div className="flex items-center gap-2.5">
              <MessageSquare className="w-4 h-4 text-amber-400" />
              <span className="font-bold text-sm text-amber-400">
                Messages & Explorer Inbox
              </span>
              <span className="text-[11px] text-slate-400">
                ({conversations.length} {conversations.length === 1 ? 'chat' : 'chats'})
              </span>
              {totalUnread > 0 && (
                <span className="bg-rose-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full animate-pulse">
                  {totalUnread} Unread
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400 font-semibold">
              <span>{isInboxOpen ? 'Close' : 'Open Inbox'}</span>
              {isInboxOpen ? (
                <ChevronUp className="w-4 h-4 text-amber-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </div>
          </button>

          {isInboxOpen && (
            <div className="border-t border-slate-800">
              {conversations.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No messages yet. Visit the <strong className="text-amber-400">Explorers</strong> tab to message fellow travelers or guides!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 h-[380px]">
                  {/* Left Column: Conversation List */}
                  <div className="border-r border-slate-800 overflow-y-auto divide-y divide-slate-800/60 bg-slate-950/50">
                    {conversations.map((conv) => {
                      const isSelected = activeChatUser?._id === conv.user._id;
                      return (
                        <button
                          key={conv.user._id}
                          onClick={() => handleSelectConversation(conv.user)}
                          className={`w-full text-left p-3.5 flex items-center gap-3 transition ${
                            isSelected ? 'bg-slate-800/90' : 'hover:bg-slate-900'
                          }`}
                        >
                          {conv.user.profilePhoto ? (
                            <img
                              src={conv.user.profilePhoto}
                              alt={conv.user.name}
                              className="w-10 h-10 rounded-full object-cover border border-amber-500/60 shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-amber-500/20 text-amber-400 font-black flex items-center justify-center text-sm shrink-0">
                              {conv.user.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-center">
                              <p className="font-bold text-xs text-white truncate">{conv.user.name}</p>
                              {conv.unreadCount > 0 && (
                                <span className="bg-rose-600 text-white text-[10px] font-black px-1.5 py-0.2 rounded-full">
                                  {conv.unreadCount}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 truncate mt-0.5">{conv.lastMessage}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Right Column: Active Chat Thread & Reply Box */}
                  <div className="md:col-span-2 flex flex-col bg-slate-950/30">
                    {activeChatUser ? (
                      <>
                        {/* Active Chat Header */}
                        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
                          <div>
                            <p className="font-bold text-xs text-white">{activeChatUser.name}</p>
                            <p className="text-[10px] text-slate-400">
                              {activeChatUser.role?.replace('_', ' / ')} • {activeChatUser.region || 'Karnataka'}
                            </p>
                          </div>
                          {getPhoneNumber(activeChatUser) && (
                            <a
                              href={`tel:${getPhoneNumber(activeChatUser)}`}
                              className="bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-600/40 px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1"
                            >
                              <Phone className="w-3 h-3" /> Call
                            </a>
                          )}
                        </div>

                        {/* Message Bubbles (Scoped scroll container) */}
                        <div
                          ref={chatContainerRef}
                          className="flex-1 overflow-y-auto p-4 space-y-2.5 text-xs"
                        >
                          {chatMessages.map((m) => {
                            const isMine = m.sender === profile._id;
                            return (
                              <div
                                key={m._id}
                                className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                              >
                                <div
                                  className={`max-w-[78%] px-3.5 py-2 rounded-2xl ${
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
                                    {isMine &&
                                      (m.seen ? (
                                        <CheckCheck className="w-3.5 h-3.5 text-blue-700" title="Seen" />
                                      ) : (
                                        <Check className="w-3.5 h-3.5 text-slate-700" title="Sent" />
                                      ))}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Reply Input */}
                        <form
                          onSubmit={handleSendReply}
                          className="p-3 border-t border-slate-800 flex items-center gap-2 bg-slate-900/40"
                        >
                          <input
                            type="text"
                            placeholder={`Reply to ${activeChatUser.name}...`}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                          />
                          <button
                            type="submit"
                            disabled={sendingReply}
                            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold p-2 rounded-xl transition disabled:opacity-50"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                        </form>
                      </>
                    ) : (
                      <div className="flex-1 flex items-center justify-center text-xs text-slate-500">
                        Select a conversation on the left to read and reply
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Tiered Exploration Badges */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <h2 className="font-bold text-sm flex items-center gap-2 text-amber-400">
              <Award className="w-5 h-5" />
              <span>GPS-Verified Exploration Badges ({count} Places Completed)</span>
            </h2>
            <span className="text-[11px] text-slate-400">
              Automatically unlocked upon arriving at destinations on the Karnataka Map
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {badges.map((b) => (
              <div
                key={b.title}
                className={`p-4 rounded-xl border text-center space-y-1 ${
                  b.unlocked
                    ? 'bg-amber-500/10 border-amber-500/40 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-500 opacity-60'
                }`}
              >
                <Award className={`w-7 h-7 mx-auto ${b.unlocked ? 'text-amber-400' : 'text-slate-600'}`} />
                <p className="font-bold text-xs">{b.title}</p>
                <p className="text-[10px]">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Completed Places Travel Feed & Photo Posting */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="font-bold text-sm text-slate-200">Explored Places & Travel Moments</h3>

          {count === 0 ? (
            <p className="text-xs text-slate-400">
              No places completed yet. Search a destination on the Karnataka Map and travel there with Live Tracking active to unlock your first spot!
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {profile.visitedPlaces.map((vp) => (
                <div key={vp._id} className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between">
                  {vp.imageUrl && (
                    <img src={vp.imageUrl} alt={vp.placeName} className="w-full h-48 object-cover" />
                  )}
                  <div className="p-4 space-y-2.5">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-sm text-emerald-400 flex items-center gap-1">
                        <MapPin className="w-4 h-4" /> {vp.placeName}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {new Date(vp.dateVisited).toLocaleDateString()}
                      </span>
                    </div>
                    {vp.caption && <p className="text-xs text-slate-300">{vp.caption}</p>}

                    {postingPlaceId === vp._id ? (
                      <form onSubmit={handlePublishPost} className="space-y-2.5 pt-2 border-t border-slate-800 text-xs">
                        <div className="flex items-center gap-3">
                          <label className="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg cursor-pointer inline-flex items-center gap-1.5 text-amber-400 font-semibold">
                            <ImageIcon className="w-3.5 h-3.5" />
                            <span>Choose Photo</span>
                            <input type="file" accept="image/*" onChange={handlePostPhotoSelect} className="hidden" />
                          </label>
                          {postForm.imageUrl && (
                            <span className="text-emerald-400 text-[11px]">✓ Photo selected</span>
                          )}
                        </div>

                        {postForm.imageUrl && (
                          <img src={postForm.imageUrl} alt="Preview" className="w-full h-32 object-cover rounded-lg border border-slate-700" />
                        )}

                        <input
                          type="text"
                          placeholder="Write a short caption about this place..."
                          value={postForm.caption}
                          onChange={(e) => setPostForm({ ...postForm, caption: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 p-2 rounded-lg text-white"
                        />
                        <div className="flex gap-2">
                          <button type="submit" className="bg-emerald-600 hover:bg-emerald-500 px-3.5 py-1.5 rounded-lg font-bold">
                            Publish Post
                          </button>
                          <button
                            type="button"
                            onClick={() => setPostingPlaceId(null)}
                            className="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        onClick={() => {
                          setPostingPlaceId(vp._id);
                          setPostForm({ imageUrl: vp.imageUrl || '', caption: vp.caption || '' });
                        }}
                        className="text-[11px] text-amber-400 hover:underline font-semibold flex items-center gap-1 pt-1"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>{vp.imageUrl ? 'Edit Photo / Caption' : 'Post Photo of This Place'}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

export default Profile;