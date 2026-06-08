import Peer from "peerjs";
import { useEffect, useRef, useState } from "react";

export function usePeer() {
  const [peerId, setPeerId] = useState<string | undefined>();
  const peerInstance = useRef<Peer | null>(null);

  useEffect(() => {
    const peer = new Peer();
    peer.on("open", (id) => {
      console.log(`Here is my peer ID : ${id}`);
      setPeerId(id);
    });
    peerInstance.current = peer;

    return () => {
      peer.destroy();
      peerInstance.current = null;
    };
  }, []);

  return { peer: peerInstance.current, peerId };
}
