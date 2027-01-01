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

export default function UserProfileModal({
  db,
  appId,
  profileUser,
  currentUser,
  groupMsgs = [],
  onClose,
}) {
  const [followers, setFollowers] = useState([]);
  const [followerNames, setFollowerNames] = useState({});
  const [showFollowers, setShowFollowers] = useState(false);
  const [bio, setBio] = useState('');
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [bioInput, setBioInput] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'media'
  const [liveRole, setLiveRole] = useState('');
  const [loading, setLoading] = useState(false);

  const matchedMsg = (Array.isArray(groupMsgs) ? groupMsgs : []).find(
    (m) =>
      profileUser?.uid &&
      m.uid &&
      String(m.uid) === String(profileUser.uid) &&
      (m.userName || m.username || m.senderName || m.authorName || m.name)
  );

  const targetName = (
    (profileUser?.name && profileUser.name !== 'Student' ? profileUser.name : '') ||
    matchedMsg?.userName ||
    matchedMsg?.username ||
    matchedMsg?.senderName ||
    matchedMsg?.authorName ||
    matchedMsg?.name ||
    (profileUser?.uid && currentUser?.uid && String(profileUser.uid) === String(currentUser.uid)
      ? currentUser.name || currentUser.displayName
      : '') ||
    'Student'
  ).trim();

  const targetDocId = profileUser
    ? targetName.toLowerCase().replace(/[^a-z0-9\u0980-\u09FF]+/g, '_')
    : '';

  // ১. লাইভ ফলোয়ার লিস্ট, নাম ও বায়ো শোনা
  useEffect(() => {
    if (!db || !profileUser || !targetDocId) {
      setFollowers([]);
      setFollowerNames({});
      setShowFollowers(false);
      setBio('');
      setIsEditingBio(false);
      setActiveTab('all');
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
      } else {
        setFollowers([]);
        setFollowerNames({});
        setBio('');
        setBioInput('');
      }
    });
    return () => unsub();
  }, [db, profileUser, targetDocId]);

  // ২. লাইভ পোর্টাল রোল চেক করা (অ্যাপ্রুভড টিচার/হোস্ট শনাক্ত করতে)
  useEffect(() => {
    if (!db || !profileUser || !targetName) {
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
          const dName = (data.name || '').trim().toLowerCase();
          if (
            (profileUser.uid && String(dId) === String(profileUser.uid)) ||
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
  }, [db, appId, profileUser, targetName]);

  if (!profileUser) return null;

  const myId = currentUser?.uid || currentUser?.id || currentUser?.name || '';
  const myName = (currentUser?.name || currentUser?.displayName || 'Student').trim();
  const isMe =
    (profileUser.uid && myId && String(profileUser.uid) === String(myId)) ||
    myName.toLowerCase() === targetName.toLowerCase();
  const isFollowing = myId ? followers.includes(myId) : false;

  // ওই ইউজারের পাঠানো সব মেসেজ ফিল্টার করা
  const userMessages = (Array.isArray(groupMsgs) ? groupMsgs : []).filter((m) => {
    const sameUid = profileUser.uid && m.uid && String(m.uid) === String(profileUser.uid);
    const sender = (m.userName || m.username || m.senderName || m.authorName || m.name || '')
      .trim()
      .toLowerCase();
    const sameName = sender && sender === targetName.toLowerCase();
    return sameUid || sameName;
  });

  // শুধু ছবি / নোটস থাকা মেসেজ
  const mediaMessages = userMessages.filter(
    (m) => (Array.isArray(m.images) && m.images.length > 0) || m.image || m.imageUrl
  );

  // মোট লাইক সংখ্যা হিসাব করা
  const totalLikes = userMessages.reduce(
    (sum, m) => sum + (Array.isArray(m.likes) ? m.likes.length : 0),
    0
  );

  // রোল ব্যাজ বের করা (liveRole > profileUser.role > currentUser.role > host > teacher)
  const rolesFromMsgs = userMessages
    .map((m) => (m.senderRole || '').toLowerCase())
    .filter(Boolean);

  const detectedRole =
    liveRole ||
    (profileUser?.role && profileUser.role.toLowerCase() !== 'student'
      ? profileUser.role.toLowerCase()
      : '') ||
    (isMe && currentUser?.role ? currentUser.role.toLowerCase() : '') ||
    (rolesFromMsgs.includes('host') ? 'host' : '') ||
    (rolesFromMsgs.includes('teacher') ? 'teacher' : '') ||
    rolesFromMsgs[rolesFromMsgs.length - 1] ||
    'student';

  // ফলোয়ার আইডি থেকে নাম বের করা
  const getFollowerDisplayName = (fid) => {
    if (followerNames[fid]) return followerNames[fid];
    if (fid === myId && myName) return myName;
    const msgByFollower = (Array.isArray(groupMsgs) ? groupMsgs : []).find(
      (m) => m.uid && String(m.uid) === String(fid) && (m.userName || m.username)
    );
    if (msgByFollower) return msgByFollower.userName || msgByFollower.username;
    return fid;
  };

  // Follow / Unfollow বাটন ক্লিক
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

  // বায়ো সেভ করা
  const handleSaveBio = async () => {
    if (!db || !isMe || loading) return;
    setLoading(true);
    try {
      const ref = doc(db, 'lc_user_profiles', targetDocId);
      await setDoc(
        ref,
        {
          name: targetName,
          bio: bioInput.trim(),
        },
        { merge: true }
      );
      setIsEditingBio(false);
    } catch (err) {
      console.error('Bio save error:', err);
    }
    setLoading(false);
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
        {/* কভার ফটো */}
        <div className="h-24 bg-gradient-to-r from-indigo-600 via-purple-600 to-emerald-600 relative shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center text-sm"
          >
            ✕
          </button>
        </div>

        {/* প্রোফাইল ছবি, নাম, ব্যাজ ও ফলো বাটন */}
        <div className="px-4 pb-3 border-b border-slate-800 relative shrink-0">
          <div className="flex items-end justify-between -mt-10 mb-2">
            {profileUser.photoURL ? (
              <img
                src={profileUser.photoURL}
                alt={targetName}
                className="w-20 h-20 rounded-full object-cover border-4 border-slate-900 bg-slate-800"
              />
            ) : (
              <div className="w-20 h-20 rounded-full border-4 border-slate-900 bg-gradient-to-br from-emerald-500 to-indigo-600 flex items-center justify-center text-2xl font-bold text-white">
                {targetName.charAt(0).toUpperCase()}
              </div>
            )}

            {myId && !isMe && (
              <button
                type="button"
                onClick={handleToggleFollow}
                disabled={loading}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-transform active:scale-95 ${
                  isFollowing
                    ? 'bg-slate-800 text-slate-200 border border-slate-600'
                    : 'bg-blue-600 hover:bg-blue-500 text-white'
                }`}
              >
                {isFollowing ? 'Following ✓' : '+ Follow'}
              </button>
            )}

            {isMe && !isEditingBio && (
              <button
                type="button"
                onClick={() => setIsEditingBio(true)}
                className="px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600"
              >
                ✏️ Edit Bio
              </button>
            )}
          </div>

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
          </div>

          {/* বায়ো / স্ট্যাটাস */}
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
            bio && <p className="text-xs text-slate-300 mt-1">{bio}</p>
          )}

          {/* ফলোয়ার, মেসেজ ও লাইক কাউন্ট */}
          <div className="flex items-center gap-3 mt-2 text-xs text-slate-400 flex-wrap">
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

          {/* কে কে ফলো করেছে তার তালিকা */}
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
                    const fName = getFollowerDisplayName(fid);
                    return (
                      <div
                        key={fid || i}
                        className="flex items-center gap-2 text-xs text-slate-200 py-1 px-1.5 rounded-lg bg-slate-900/60"
                      >
                        <div className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center text-[10px] font-bold text-white shrink-0">
                          {fName.charAt(0).toUpperCase()}
                        </div>
                        <span className="truncate">{fName}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ট্যাব: সব মেসেজ | ছবি ও নোটস */}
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

        {/* তার পাঠানো মেসেজ / ছবির তালিকা */}
        <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
          {displayedMessages.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">
              {activeTab === 'media'
                ? 'এই গ্রুপে এখনো কোনো ছবি বা নোটস পাঠাননি।'
                : 'এই গ্রুপে এখনো কোনো মেসেজ নেই।'}
            </p>
          ) : (
            displayedMessages.map((m, idx) => {
              const imgs =
                Array.isArray(m.images) && m.images.length > 0
                  ? m.images
                  : m.image || m.imageUrl
                  ? [m.image || m.imageUrl]
                  : [];

              return (
                <div
                  key={m.id || idx}
                  className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/70 text-xs space-y-1.5"
                >
                  {imgs.length > 0 && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {imgs.map((src, i) => (
                        <img
                          key={i}
                          src={src}
                          alt="attachment"
                          className="w-full max-h-36 object-cover rounded-lg border border-slate-700"
                        />
                      ))}
                    </div>
                  )}
                  {(m.text || m.message) && (
                    <p className="text-slate-100 whitespace-pre-wrap break-words">
                      {m.text || m.message}
                    </p>
                  )}
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>
                      {Array.isArray(m.likes) && m.likes.length > 0 ? `👍 ${m.likes.length}` : ''}
                    </span>
                    {m.timeStr && <span>{m.timeStr}</span>}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
