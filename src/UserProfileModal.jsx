import React, { useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc, arrayUnion, arrayRemove } from 'firebase/firestore';

export default function UserProfileModal({
  db,
  profileUser,
  currentUser,
  groupMsgs = [],
  onClose,
}) {
  const [followers, setFollowers] = useState([]);
  const [loading, setLoading] = useState(false);

  const matchedMsg = (Array.isArray(groupMsgs) ? groupMsgs : []).find(
    (m) =>
      profileUser?.uid &&
      m.uid &&
      String(m.uid) === String(profileUser.uid) &&
      (m.userName || m.senderName || m.authorName || m.name)
  );

  const targetName = (
    (profileUser?.name && profileUser.name !== 'Student' ? profileUser.name : '') ||
    matchedMsg?.userName ||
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

  // লাইভ ফলোয়ার লিস্ট শোনা (সবসময় early return-এর আগে থাকতে হবে)
  useEffect(() => {
    if (!db || !profileUser || !targetDocId) {
      setFollowers([]);
      return;
    }
    const ref = doc(db, 'lc_user_profiles', targetDocId);
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists()) {
        setFollowers(Array.isArray(snap.data().followers) ? snap.data().followers : []);
      } else {
        setFollowers([]);
      }
    });
    return () => unsub();
  }, [db, profileUser, targetDocId]);

  if (!profileUser) return null;

  const myId = currentUser?.uid || currentUser?.id || currentUser?.name || '';
  const isFollowing = myId ? followers.includes(myId) : false;

  // ওই ইউজারের পাঠানো সব মেসেজ ফিল্টার করা (uid এবং নাম দুটি দিয়েই)
  const userMessages = (Array.isArray(groupMsgs) ? groupMsgs : []).filter((m) => {
    const sameUid = profileUser.uid && m.uid && String(m.uid) === String(profileUser.uid);
    const sender = (m.userName || m.senderName || m.authorName || m.name || '').trim().toLowerCase();
    const sameName = sender && sender === targetName.toLowerCase();
    return sameUid || sameName;
  });

  // Follow / Unfollow বাটন ক্লিক
  const handleToggleFollow = async () => {
    if (!db || !myId || loading) return;
    setLoading(true);
    try {
      const ref = doc(db, 'lc_user_profiles', targetDocId);
      await setDoc(
        ref,
        {
          name: targetName,
          followers: isFollowing ? arrayRemove(myId) : arrayUnion(myId),
        },
        { merge: true }
      );
    } catch (err) {
      console.error('Follow error:', err);
    }
    setLoading(false);
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[85vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 text-slate-100 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Facebook-স্টাইল কভার ফটো */}
        <div className="h-24 bg-gradient-to-r from-indigo-600 via-purple-600 to-emerald-600 relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center text-sm"
          >
            ✕
          </button>
        </div>

        {/* প্রোফাইল ছবি, নাম ও ফলো বাটন */}
        <div className="px-4 pb-3 border-b border-slate-800 relative">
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

            {myId && currentUser?.name !== targetName && (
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
          </div>

          <h2 className="text-lg font-bold text-white leading-tight">{targetName}</h2>
          <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
            <span>
              <strong className="text-white">{followers.length}</strong> ফলোয়ার
            </span>
            <span>•</span>
            <span>
              <strong className="text-white">{userMessages.length}</strong> টি মেসেজ
            </span>
          </div>
        </div>

        {/* তার পাঠানো মেসেজগুলোর তালিকা */}
        <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
          <h3 className="text-xs font-semibold text-emerald-400 uppercase tracking-wide mb-1">
            পাঠানো মেসেজসমূহ
          </h3>

          {userMessages.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">
              এই গ্রুপে এখনো কোনো মেসেজ নেই।
            </p>
          ) : (
            userMessages
              .slice()
              .reverse()
              .map((m, idx) => (
                <div
                  key={m.id || idx}
                  className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/70 text-xs"
                >
                  <p className="text-slate-100 whitespace-pre-wrap break-words">
                    {m.text || m.message || (m.image || m.imageUrl ? '📷 একটি ছবি পাঠিয়েছেন' : '')}
                  </p>
                  {m.timeStr && (
                    <span className="block text-[10px] text-slate-400 mt-1 text-right">
                      {m.timeStr}
                    </span>
                  )}
                </div>
              ))
          )}
        </div>
      </div>
    </div>
  );
}
