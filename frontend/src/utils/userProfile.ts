import type { User } from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { db, handleFirestoreError, OperationType } from '../firebase'

const inFlightProfileSyncs = new Map<string, Promise<void>>()

export function ensureUserProfile(firebaseUser: User): Promise<void> {
  const uid = firebaseUser.uid
  const existingPromise = inFlightProfileSyncs.get(uid)
  if (existingPromise) {
    return existingPromise
  }

  const syncPromise = (async () => {
    const userDocPath = `users/${uid}`
    const ref = doc(db, 'users', uid)
    const displayName = (
      firebaseUser.displayName ||
      firebaseUser.email?.split('@')[0] ||
      'DocuTools User'
    ).slice(0, 100)
    const email = (firebaseUser.email || '').slice(0, 200)
    const photoURL = firebaseUser.photoURL ? firebaseUser.photoURL.slice(0, 500) : undefined

    if (!email || !firebaseUser.emailVerified) return

    let snap
    try {
      snap = await getDoc(ref)
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, userDocPath)
    }

    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
      if (photoURL) payload.photoURL = photoURL
      try {
        await setDoc(ref, payload)
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, userDocPath)
      }
    } else {
      const existing = snap.data()
      const changed =
        existing.displayName !== displayName ||
        existing.email !== email ||
        (photoURL && existing.photoURL !== photoURL)
      if (changed) {
        const updatePayload: Record<string, unknown> = {
          displayName,
          email,
          updatedAt: serverTimestamp(),
        }
        if (photoURL) updatePayload.photoURL = photoURL
        try {
          await updateDoc(ref, updatePayload)
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, userDocPath)
        }
      }
    }
  })().finally(() => {
    inFlightProfileSyncs.delete(uid)
  })

  inFlightProfileSyncs.set(uid, syncPromise)
  return syncPromise
}
