import React, { useEffect, useState } from 'react';
import {
  doc,
  onSnapshot,
  setDoc,
  arrayUnion,
  arrayRemove,
  collection,
  getDocs,
} from 'firebase/firestore';

const COVER_THEMES = {
  default: 'from-indigo-600 via-purple-600 to-emerald-600',
  ocean: 'from-cyan-500 via-blue-600 to-indigo-700',
  sunset: 'from-amber-500 via-orange-600 to-rose-600',
  emerald: 'from-emerald-500 via-teal-600 to-cyan-700',
  midnight: 'from-slate-700 via-slate-900 to-indigo-950',
};

const COVER_FONTS = {
  serif: { label: 'Classic', className: 'font-serif italic tracking-wide' },
  mono: { label: 'Mono', className: 'font-mono tracking-widest uppercase text-sm' },
  sans: { label: 'Bold', className: 'font-sans font-extrabold tracking-tight' },
  elegant: { label: 'Soft', className: 'font-serif tracking-[0.2em] font-light' },
};

const STATUS_OPTIONS = [
  { key: 'reading', label: '📚 Reading' },
  { key: 'busy', label: '🔥 Busy' },
  { key: 'helping', label: '💡 Ready to Help' },
  { key: 'break', label: '😴 Break' },
  { key: '', label: 'None' },
];

export default function UserProfileModal({
  db,
  appId,
  profileUser,
  currentUser,
  groupMsgs = [],
  onClose,
}) {
  const [activeProfile, setActiveProfile] = useState(profileUser);
  const [followers, setFollowers] = useState([]);
  const [followerNames, setFollowerNames] = useState({});
  const [showFollowers, setShowFollowers] = useState(false);
  const [bio, setBio] = useState('');
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [bioInput, setBioInput] = useState('');
  const [coverTheme, setCoverTheme] = useState('default');
  const [coverText, setCoverText] = useState('');
  const [coverTextInput, setCoverTextInput] = useState('');
  const [coverFont, setCoverFont] = useState('serif');
  const [isEditingCover, setIsEditingCover] = useState(false);
  const [statusTag, setStatusTag] = useState('');
  const [showStatusPicker, setShowStatusPicker] = useState(false);
  const [hideMessages, setHideMessages] = useState(false);
  const [idCopied, setIdCopied] = useState(false);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'media'
  const [liveRole, setLiveRole] = useState('');
  const [lightboxImg, setLightboxImg] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setActiveProfile(profileUser);
    setShowFollowers(false);
    setActiveTab('all');
    setIsEditingBio(false);
    setIsEditingCover(false);
    setShowStatusPicker(false);
    setLightboxImg(null);
  }, [profileUser]);

  const matchedMsg = (Array.isArray(groupMsgs) ? groupMsgs : []).find(
    (m) =>
      activeProfile?.uid &&
      m.uid &&
      String(m.uid) === String(activeProfile.uid) &&
      (m.userName || m.username || m.senderName || m.authorName || m.name)
  );

  const targetName = (
    (activeProfile?.name && activeProfile.name !== 'Student' ? activeProfile.name : '') ||
    matchedMsg?.userName ||
    matchedMsg?.username ||
    matchedMsg?.senderName ||
    matchedMsg?.authorName ||
    matchedMsg?.name ||
    (activeProfile?.uid &&
    currentUser?.uid &&
    String(activeProfile.uid) === String(currentUser.uid)
      ? currentUser.name || currentUser.displayName
      : '') ||
    'Student'
  ).trim();

  const targetDocId = activeProfile
    ? targetName.toLowerCase().replace(/[^a-z0-9\u0980-\u09FF]+/g, '_')
    : '';

  // ১. লাইভ ফলোয়ার লিস্ট, নাম, বায়ো, কভার থিম, কভার টেক্সট, স্ট্যাটাস ও প্রাইভেসি শোনা
  useEffect(() => {
    if (!db || !activeProfile || !targetDocId) {
      setFollowers([]);
      setFollowerNames({});
      setShowFollowers(false);
      setBio('');
      setCoverTheme('default');
      setCoverText('');
      setCoverTextInput('');
      setCoverFont('serif');
      setStatusTag('');
      setHideMessages(false);
      setIsEditingBio(false);
      setIsEditingCover(false);
      setShowStatusPicker(false);
      return;
    }
    const ref = doc(db, 'lc_user_profiles', targetDocId);
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setFollowers(Array.isArray(data.followers) ? data.followers : []);
        setFollowerNames(
          data.followerNames && typeof data.followerNames === 'object' ? data.followerNames : {}
        );
        const savedBio = typeof data.bio === 'string' ? data.bio : '';
        setBio(savedBio);
        setBioInput(savedBio);
        setCoverTheme(
          data.coverTheme && COVER_THEMES[data.coverTheme] ? data.coverTheme : 'default'
        );
        const savedCoverText = typeof data.coverText === 'string' ? data.coverText : '';
        setCoverText(savedCoverText);
        setCoverTextInput(savedCoverText);
        setCoverFont(data.coverFont && COVER_FONTS[data.coverFont] ? data.coverFont : 'serif');
        setStatusTag(typeof data.statusTag === 'string' ? data.statusTag : '');
        setHideMessages(Boolean(data.hideMessages));
      } else {
        setFollowers([]);
        setFollowerNames({});
        setBio('');
        setBioInput('');
        setCoverTheme('default');
        setCoverText('');
        setCoverTextInput('');
        setCoverFont('serif');
        setStatusTag('');
        setHideMessages(false);
      }
    });
    return () => unsub();
  }, [db, activeProfile, targetDocId]);
  // ২. লাইভ পোর্টাল রোল চেক করা
  useEffect(() => {
    if (!db || !activeProfile || !targetName) {
      setLiveRole('');
      return;
    }
    let active = true;
    const fetchPortalRole = async () => {
      const colRef = appId
        ? collection(db, 'artifacts', appId, 'public', 'data', 'lc_portal_users')
        : collection(db, 'lc_portal_users');

      try {
        const snap = await getDocs(colRef);
        if (!active) return;
        let found = '';
        snap.forEach((d) => {
          const data = d.data();
          const dId = d.id;
          const dName = (data.name || data.userName || data.displayName || '').trim().toLowerCase();
          if (
            (activeProfile.uid && String(dId) === String(activeProfile.uid)) ||
            (dName && dName === targetName.toLowerCase())
          ) {
            found = (data.role || '').toLowerCase();
          }
        });
        if (found) setLiveRole(found);
      } catch (err) {
        // কালেকশন পাথ ভিন্ন হলে মেসেজের রোল ব্যবহার হবে
      }
    };
    fetchPortalRole();
    return () => {
      active = false;
    };
  }, [db, appId, activeProfile, targetName]);

  if (!activeProfile) return null;

  const myId = currentUser?.uid || currentUser?.id || currentUser?.name || '';
  const myName = (currentUser?.name || currentUser?.displayName || 'Student').trim();
  const isMe =
    (activeProfile.uid && myId && String(activeProfile.uid) === String(myId)) ||
    myName.toLowerCase() === targetName.toLowerCase();
  const isFollowing = myId ? followers.includes(myId) : false;

  const userMessages = (Array.isArray(groupMsgs) ? groupMsgs : []).filter((m) => {
    const sameUid = activeProfile.uid && m.uid && String(m.uid) === String(activeProfile.uid);
    const sender = (m.userName || m.username || m.senderName || m.authorName || m.name || '')
      .trim()
      .toLowerCase();
    const sameName = sender && sender === targetName.toLowerCase();
    return sameUid || sameName;
  });

  const mediaMessages = userMessages.filter(
    (m) => (Array.isArray(m.images) && m.images.length > 0) || m.image || m.imageUrl
  );

  const totalLikes = userMessages.reduce(
    (sum, m) => sum + (Array.isArray(m.likes) ? m.likes.length : 0),
    0
  );

  const badges = [];
  if (userMessages.length >= 10)
    badges.push({ label: 'Active Learner', color: 'bg-sky-500/20 text-sky-300 border-sky-500/40' });
  if (totalLikes >= 20)
    badges.push({ label: 'Top Helper', color: 'bg-amber-500/20 text-amber-300 border-amber-500/40' });
  if (mediaMessages.length >= 1)
    badges.push({ label: 'Note Sharer', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' });

  const rolesFromMsgs = userMessages
    .map((m) => (m.senderRole || '').toLowerCase())
    .filter(Boolean);

  const detectedRole =
    liveRole ||
    (activeProfile?.role && activeProfile.role.toLowerCase() !== 'student'
      ? activeProfile.role.toLowerCase()
      : '') ||
    (isMe && currentUser?.role ? currentUser.role.toLowerCase() : '') ||
    (rolesFromMsgs.includes('host') ? 'host' : '') ||
    (rolesFromMsgs.includes('teacher') ? 'teacher' : '') ||
    rolesFromMsgs[rolesFromMsgs.length - 1] ||
    'student';

  const currentStatusObj = STATUS_OPTIONS.find((s) => s.key === statusTag && s.key !== '');

  const getFollowerInfo = (fid) => {
    const msgByFollower = (Array.isArray(groupMsgs) ? groupMsgs : []).find(
      (m) => m.uid && String(m.uid) === String(fid) && (m.userName || m.username)
    );
    const name =
      followerNames[fid] ||
      (fid === myId && myName) ||
      (msgByFollower ? msgByFollower.userName || msgByFollower.username : '') ||
      fid;
    const photoURL = msgByFollower?.userPhoto || '';
    const role = msgByFollower?.senderRole || '';
    return { uid: fid, name, photoURL, role };
  };

  const handleToggleFollow = async () => {
    if (!db || !myId || loading) return;
    setLoading(true);
    try {
      const ref = doc(db, 'lc_user_profiles', targetDocId);
      const updatedNames = { ...followerNames };
      if (isFollowing) {
        delete updatedNames[myId];
      } else {
        updatedNames[myId] = myName;
      }
      await setDoc(
        ref,
        {
          name: targetName,
          followers: isFollowing ? arrayRemove(myId) : arrayUnion(myId),
          followerNames: updatedNames,
        },
        { merge: true }
      );
    } catch (err) {
      console.error('Follow error:', err);
    }
    setLoading(false);
  };

  const handleSaveBio = async () => {
    if (!db || !isMe || loading) return;
    setLoading(true);
    try {
      const ref = doc(db, 'lc_user_profiles', targetDocId);
      await setDoc(ref, { name: targetName, bio: bioInput.trim() }, { merge: true });
      setIsEditingBio(false);
    } catch (err) {
      console.error('Bio save error:', err);
    }
    setLoading(false);
  };

  const handleSelectTheme = async (themeKey) => {
    if (!db || !isMe || loading) return;
    setCoverTheme(themeKey);
    try {
      const ref = doc(db, 'lc_user_profiles', targetDocId);
      await setDoc(ref, { name: targetName, coverTheme: themeKey }, { merge: true });
    } catch (err) {
      console.error('Theme save error:', err);
    }
  };

  const handleSaveCoverText = async () => {
    if (!db || !isMe || loading) return;
    setLoading(true);
    try {
      const ref = doc(db, 'lc_user_profiles', targetDocId);
      await setDoc(
        ref,
        { name: targetName, coverText: coverTextInput.trim(), coverFont },
        { merge: true }
      );
      setIsEditingCover(false);
    } catch (err) {
      console.error('Cover text save error:', err);
    }
    setLoading(false);
  };

  const handleSelectStatus = async (statusKey) => {
    if (!db || !isMe || loading) return;
    setStatusTag(statusKey);
    setShowStatusPicker(false);
    try {
      const ref = doc(db, 'lc_user_profiles', targetDocId);
      await setDoc(ref, { name: targetName, statusTag: statusKey }, { merge: true });
    } catch (err) {
      console.error('Status save error:', err);
    }
  };

  const handleTogglePrivacy = async () => {
    if (!db || !isMe || loading) return;
    const nextVal = !hideMessages;
    setHideMessages(nextVal);
    try {
      const ref = doc(db, 'lc_user_profiles', targetDocId);
      await setDoc(ref, { name: targetName, hideMessages: nextVal }, { merge: true });
    } catch (err) {
      console.error('Privacy toggle error:', err);
    }
  };

  const handleCopyProfileId = async () => {
    const shareText = `${targetName} (ID: ${activeProfile.uid || targetDocId})`;
    try {
      await navigator.clipboard.writeText(shareText);
      setIdCopied(true);
      setTimeout(() => setIdCopied(false), 1600);
    } catch (err) {
      console.error('Copy ID failed:', err);
    }
  };

  const handleCopyText = async (text, id) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };

  const displayedMessages = (activeTab === 'media' ? mediaMessages : userMessages).slice().reverse();
  return (
    <div
      className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[85vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 text-slate-100 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* কাস্টম গ্র্যাডিয়েন্ট কভার ও স্টাইলিশ লেখা */}
        <div
          className={`h-24 bg-gradient-to-r ${
            COVER_THEMES[coverTheme] || COVER_THEMES.default
          } relative shrink-0 transition-all duration-300`}
        >
          <div className="absolute inset-0 flex items-center justify-center px-10 text-center pointer-events-none">
            <span
              className={`text-white/95 text-lg sm:text-xl drop-shadow-md select-none ${
                (COVER_FONTS[coverFont] || COVER_FONTS.serif).className
              }`}
            >
              {coverText || targetName}
            </span>
          </div>

          {activeProfile !== profileUser ? (
            <button
              type="button"
              onClick={() => setActiveProfile(profileUser)}
              className="absolute top-2.5 left-2.5 px-2.5 h-7 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center text-xs font-semibold"
            >
              ← Back
            </button>
          ) : (
            isMe && (
              <button
                type="button"
                onClick={() => setIsEditingCover((prev) => !prev)}
                className="absolute top-2.5 left-2.5 px-2.5 h-7 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center text-[11px] font-semibold"
              >
                ✍️ কভার লেখা
              </button>
            )
          )}

          <button
            type="button"
            onClick={onClose}
            className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center text-sm"
          >
            ✕
          </button>
        </div>

        {/* প্রোফাইল ছবি, নাম, ব্যাজ, থিম পিকার ও ফলো বাটন */}
        <div className="px-4 pb-3 border-b border-slate-800 relative shrink-0">
          <div className="flex items-end justify-between -mt-10 mb-2">
            {activeProfile.photoURL ? (
              <img
                src={activeProfile.photoURL}
                alt={targetName}
                onClick={() => setLightboxImg(activeProfile.photoURL)}
                className="w-20 h-20 rounded-full object-cover border-4 border-slate-900 bg-slate-800 cursor-pointer"
              />
            ) : (
              <div className="w-20 h-20 rounded-full border-4 border-slate-900 bg-gradient-to-br from-emerald-500 to-indigo-600 flex items-center justify-center text-2xl font-bold text-white">
                {targetName.charAt(0).toUpperCase()}
              </div>
            )}

            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              {isMe && !isEditingBio && (
                <>
                  <div className="flex items-center gap-1 bg-slate-800/80 px-2 py-1 rounded-full border border-slate-700">
                    {Object.entries(COVER_THEMES).map(([key, gradient]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleSelectTheme(key)}
                        title={key}
                        className={`w-3.5 h-3.5 rounded-full bg-gradient-to-r ${gradient} transition-transform ${
                          coverTheme === key ? 'scale-125 ring-2 ring-white' : 'opacity-70 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsEditingBio(true)}
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600"
                  >
                    ✏️ Bio
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={handleCopyProfileId}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-600"
              >
                {idCopied ? 'Copied ✓' : '🔗 ID'}
              </button>

              {myId && !isMe && (
                <button
                  type="button"
                  onClick={handleToggleFollow}
                  disabled={loading}
                  className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-transform active:scale-95 ${
                    isFollowing
                      ? 'bg-slate-800 text-slate-200 border border-slate-600'
                      : 'bg-blue-600 hover:bg-blue-500 text-white'
                  }`}
                >
                  {isFollowing ? 'Following ✓' : '+ Follow'}
                </button>
              )}
            </div>
          </div>

          {/* নাম, রোল ব্যাজ ও স্ট্যাটাস পিল */}
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-bold text-white leading-tight">{targetName}</h2>
            {detectedRole === 'host' && (
              <span className="text-[10px] bg-amber-400 text-black px-2 py-0.5 rounded-full font-bold">
                HOST
              </span>
            )}
            {detectedRole === 'teacher' && (
              <span className="text-[10px] bg-emerald-400 text-black px-2 py-0.5 rounded-full font-bold">
                TEACHER
              </span>
            )}
            {detectedRole !== 'host' && detectedRole !== 'teacher' && (
              <span className="text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 px-2 py-0.5 rounded-full font-semibold">
                Student
              </span>
            )}

            {currentStatusObj && (
              <span className="text-[10px] bg-slate-800 text-slate-200 border border-slate-600 px-2 py-0.5 rounded-full font-medium">
                {currentStatusObj.label}
              </span>
            )}

            {isMe && (
              <button
                type="button"
                onClick={() => setShowStatusPicker((prev) => !prev)}
                className="text-[10px] text-indigo-300 hover:text-indigo-200 underline"
              >
                {currentStatusObj ? 'বদলান' : '+ মুড'}
              </button>
            )}
          </div>

          {/* নিজের স্ট্যাটাস / মুড পিকার */}
          {showStatusPicker && isMe && (
            <div className="mt-2 flex items-center gap-1.5 flex-wrap p-2 rounded-xl bg-slate-800/90 border border-slate-700">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.key || 'none'}
                  type="button"
                  onClick={() => handleSelectStatus(opt.key)}
                  className={`px-2.5 py-1 rounded-full text-[10px] border transition ${
                    statusTag === opt.key
                      ? 'bg-emerald-600 border-emerald-400 text-white font-semibold'
                      : 'bg-slate-900 border-slate-600 text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {badges.length > 0 && (
            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
              {badges.map((b) => (
                <span
                  key={b.label}
                  className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${b.color}`}
                >
                  ★ {b.label}
                </span>
              ))}
            </div>
          )}

          {isEditingCover && isMe && (
            <div className="mt-2 p-2 rounded-xl bg-slate-800/90 border border-slate-700 space-y-2">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={coverTextInput}
                  onChange={(e) => setCoverTextInput(e.target.value)}
                  maxLength={32}
                  placeholder="কভারে যা লিখতে চান (যেমন: Dream Big)"
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-600 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={handleSaveCoverText}
                  disabled={loading}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                >
                  Save
                </button>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {Object.entries(COVER_FONTS).map(([key, fontObj]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCoverFont(key)}
                    className={`px-2.5 py-1 rounded-full text-[10px] border transition ${
                      coverFont === key
                        ? 'bg-indigo-600 border-indigo-400 text-white'
                        : 'bg-slate-900 border-slate-600 text-slate-300'
                    }`}
                  >
                    {fontObj.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {isEditingBio ? (
            <div className="mt-2 flex gap-1.5">
              <input
                type="text"
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value)}
                maxLength={80}
                placeholder="যেমন: Class 10 • Math lover"
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-600 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleSaveBio}
                disabled={loading}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsEditingBio(false);
                  setBioInput(bio);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-300"
              >
                ✕
              </button>
            </div>
          ) : (
            bio && <p className="text-xs text-slate-300 mt-1.5">{bio}</p>
          )}

          <div className="flex items-center justify-between gap-2 mt-2 text-xs text-slate-400 flex-wrap">
            <div className="flex items-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => setShowFollowers((prev) => !prev)}
                className="hover:underline text-slate-300 flex items-center gap-1"
              >
                <strong className="text-white">{followers.length}</strong> ফলোয়ার
              </button>
              <span>•</span>
              <span>
                <strong className="text-white">{userMessages.length}</strong> টি মেসেজ
              </span>
              <span>•</span>
              <span>
                <strong className="text-sky-400">{totalLikes}</strong> লাইক
              </span>
            </div>

            {/* প্রাইভেসি টগল (শুধু নিজের প্রোফাইলে) */}
            {isMe && (
              <button
                type="button"
                onClick={handleTogglePrivacy}
                className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border transition ${
                  hideMessages
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                }`}
              >
                {hideMessages ? '🔒 মেসেজ লুকানো' : '👁️ মেসেজ দৃশ্যমান'}
              </button>
            )}
          </div>

          {showFollowers && (
            <div className="mt-2.5 p-2.5 rounded-xl bg-slate-800/90 border border-slate-700/80 max-h-32 overflow-y-auto">
              <p className="text-[11px] font-semibold text-blue-400 mb-1.5">
                ফলোয়ার তালিকা ({followers.length})
              </p>
              {followers.length === 0 ? (
                <p className="text-[11px] text-slate-400">এখনো কেউ ফলো করেনি।</p>
              ) : (
                <div className="space-y-1">
                  {followers.map((fid, i) => {
                    const info = getFollowerInfo(fid);
                    return (
                      <button
                        key={fid || i}
                        type="button"
                        onClick={() => {
                          setActiveProfile(info);
                          setShowFollowers(false);
                        }}
                        className="w-full flex items-center gap-2 text-xs text-slate-200 py-1 px-1.5 rounded-lg bg-slate-900/60 hover:bg-slate-700/80 transition text-left"
                      >
                        {info.photoURL ? (
                          <img
                            src={info.photoURL}
                            alt={info.name}
                            className="w-5 h-5 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center text-[10px] font-bold text-white shrink-0">
                            {info.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span className="truncate flex-1">{info.name}</span>
                        <span className="text-[10px] text-slate-400">→</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex border-b border-slate-800 text-xs font-semibold shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`flex-1 py-2 transition ${
              activeTab === 'all'
                ? 'text-emerald-400 border-b-2 border-emerald-400 bg-slate-800/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            সব মেসেজ ({userMessages.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('media')}
            className={`flex-1 py-2 transition ${
              activeTab === 'media'
                ? 'text-emerald-400 border-b-2 border-emerald-400 bg-slate-800/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            ছবি ও নোটস ({mediaMessages.length})
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
          {hideMessages && !isMe ? (
            <div className="text-center py-8 space-y-1">
              <p className="text-2xl">🔒</p>
              <p className="text-xs font-semibold text-slate-200">মেসেজগুলো প্রাইভেট রাখা হয়েছে</p>
              <p className="text-[11px] text-slate-400">
                এই ব্যবহারকারী তার পুরোনো মেসেজগুলো অন্যদের থেকে লুকিয়ে রেখেছেন।
              </p>
            </div>
          ) : displayedMessages.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">
              {activeTab === 'media'
                ? 'এই গ্রুপে এখনো কোনো ছবি বা নোটস পাঠাননি।'
                : 'এই গ্রুপে এখনো কোনো মেসেজ নেই।'}
            </p>
          ) : (
            displayedMessages.map((m, idx) => {
              const msgId = m.id || idx;
              const msgText = m.text || m.message || '';
              const imgs =
                Array.isArray(m.images) && m.images.length > 0
                  ? m.images
                  : m.image || m.imageUrl
                  ? [m.image || m.imageUrl]
                  : [];

              return (
                <div
                  key={msgId}
                  className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/70 text-xs space-y-1.5"
                >
                  {imgs.length > 0 && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {imgs.map((src, i) => (
                        <img
                          key={i}
                          src={src}
                          alt="attachment"
                          onClick={() => setLightboxImg(src)}
                          className="w-full max-h-36 object-cover rounded-lg border border-slate-700 cursor-zoom-in hover:opacity-90 transition"
                        />
                      ))}
                    </div>
                  )}
                  {msgText && (
                    <p className="text-slate-100 whitespace-pre-wrap break-words">{msgText}</p>
                  )}
                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                    <div className="flex items-center gap-2">
                      <span>
                        {Array.isArray(m.likes) && m.likes.length > 0 ? `👍 ${m.likes.length}` : ''}
                      </span>
                      {msgText && (
                        <button
                          type="button"
                          onClick={() => handleCopyText(msgText, msgId)}
                          className="text-slate-400 hover:text-emerald-400 transition"
                        >
                          {copiedId === msgId ? 'Copied ✓' : 'Copy'}
                        </button>
                      )}
                    </div>
                    {m.timeStr && <span>{m.timeStr}</span>}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {lightboxImg && (
        <div
          className="fixed inset-0 z-[120] bg-black/90 flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxImg(null);
          }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxImg(null);
            }}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center text-base"
          >
            ✕
          </button>
          <img
            src={lightboxImg}
            alt="Full preview"
            className="max-w-full max-h-[88vh] object-contain rounded-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
