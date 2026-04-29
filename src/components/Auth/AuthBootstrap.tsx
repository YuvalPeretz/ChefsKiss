import useAuth from '../../hooks/useAuth';

/** Subscribes to Firebase auth and syncs into `useUser` on every route. */
export default function AuthBootstrap() {
  useAuth();
  return null;
}
