# ---- V7.96 multiplayer: handshake fix, delta world sync hooks, faster mob snapshots, remote expressions
edit('mp-handshake-fix',
     "if(!guestConn||!guestConn.open||session&&session.role==='client'){clearGuestSnapshotTimer();return}",
     "if(!guestConn||!guestConn.open||!session||session.role!=='client'){clearGuestSnapshotTimer();return}")
edit('mp-internals',
     "function transportOpen(){",
     "window.__sfMPX=function(){return{hostConnections,sendDirect,channelBufferedBytes,applySharedWorld,persistHostWorldCheckpoint,remotePlayers,guestPickedItemIds,send,get session(){return session},get guestConn(){return guestConn},get localId(){return localId}}};function transportOpen(){")
edit('mp-no-full-sync-peers',
     "function sendSharedWorldToPeers(data,exceptId=''){if(!data||!session||session.role!=='host')return false;",
     "function sendSharedWorldToPeers(data,exceptId=''){if(!data||!session||session.role!=='host')return false;if(window.SFCE&&SFCE.mp&&SFCE.mp.on)return true;")
edit('mp-no-full-sync',
     "function sendSharedWorld(force=false,partial=false){if(!transportOpen())return false;if(session&&session.role==='client')return sendGroundItemDelta();",
     "function sendSharedWorld(force=false,partial=false){if(!transportOpen())return false;if(session&&session.role==='client')return sendGroundItemDelta();if(session&&session.role==='host'&&window.SFCE&&SFCE.mp&&SFCE.mp.on)return false;")
edit('mp-join-transfer-hook',
     "function sendWorldTransfer(rec,payload,quiet=false){if(!rec||!hostConnections.has(rec.id)||!rec.approved)return false;",
     "function sendWorldTransfer(rec,payload,quiet=false){if(!rec||!hostConnections.has(rec.id)||!rec.approved)return false;if(!quiet&&window.SFCE&&SFCE.mp&&SFCE.mp.onJoinTransfer){try{SFCE.mp.onJoinTransfer(rec)}catch(e){console.warn('V7.96 net join',e)}}")
edit('mp-guest-msg-hook',
     "function handleMessage(m){try{if(!m||typeof m!=='object')return;",
     "function handleMessage(m){try{if(!m||typeof m!=='object')return;if(window.SFCE&&SFCE.mp&&SFCE.mp.onMessage&&SFCE.mp.onMessage(m))return;")
edit('mp-host-msg-hook',
     "if(!rec.joined&&!['join_approval_ack','leave','join_ack','join_nack','world_snapshot_request'].includes(String(m.type||'')))return;",
     "if(!rec.joined&&!['join_approval_ack','leave','join_ack','join_nack','world_snapshot_request'].includes(String(m.type||'')))return;if(window.SFCE&&SFCE.mp&&SFCE.mp.onHostData&&SFCE.mp.onHostData(rec,m))return;")
edit('mp-leave-hook',
     "function clearSession(sendLeave){const oldRole=session&&session.role;",
     "function clearSession(sendLeave){const oldRole=session&&session.role;if(window.SFCE&&SFCE.mp&&SFCE.mp.onLeave){try{SFCE.mp.onLeave(oldRole)}catch(e){}}")
edit('mp-entity-rate', "ENTITY_MS=500", "ENTITY_MS=110")
edit('mp-entity-smooth',
     "e.type=row[1];e.x=Number(row[2])||0;e.y=Number(row[3])||0;",
     "e.type=row[1];if(window.SFCE&&SFCE.mp&&SFCE.mp.entPos)SFCE.mp.entPos(e,Number(row[2])||0,Number(row[3])||0);else{e.x=Number(row[2])||0;e.y=Number(row[3])||0}")
edit('mp-remote-pid',
     "const remoteAvatar=Object.assign({},s,s.equipment||{},{radius:Math.max(12,Math.min(24,Number(s.radius)||18))})",
     "const remoteAvatar=Object.assign({},s,s.equipment||{},{radius:Math.max(12,Math.min(24,Number(s.radius)||18)),__pid:String(p.id||'')})")
edit('mp-join-ack-no-full-world',
     "const shared=captureSharedWorld(true);if(shared)sendWorldTransfer(rec,{type:'world_state',id:localId,data:shared},true);sendEntitySnapshotTo(rec)}",
     "const shared=captureSharedWorld(true);if(shared&&!(window.SFCE&&SFCE.mp&&SFCE.mp.on))sendWorldTransfer(rec,{type:'world_state',id:localId,data:shared},true);sendEntitySnapshotTo(rec)}")
# first-time joins never loaded the world (only the 25 s reconnect path did): only treat it as a re-ack when a world is already loaded
edit('mp-first-join-loads-world',
     "if(session&&session.role==='client'&&String(session.code)===String(m.code||'')){if(!session.reconnecting){try{send({type:'join_ack',code:session.code,state:localState()})}catch{}return}",
     "if(session&&session.role==='client'&&session.worldId&&String(session.code)===String(m.code||'')){if(!session.reconnecting){try{send({type:'join_ack',code:session.code,state:localState()})}catch{}return}")
edit('mp-state-shape',
     "const st=localState();if(!st)return false;st.seq=++stateSeq;st.sentAt=Date.now();",
     "const st=localState();if(!st)return false;if(window.SFCE&&SFCE.mp&&SFCE.mp.shapeState&&SFCE.mp.shapeState(st,force)===false)return false;st.seq=++stateSeq;st.sentAt=Date.now();")
