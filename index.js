let peerConnectionA;
let peerConnectionB;
let dataChannelA;
let dataChannelB;
let red = 4

const configuration = {
    iceServers: [
       {
        urls: "stun:stun.l.google.com:19302"
       }, 
    //  {
            //Place proper turn servers here for over the internet connections
            // urls: "turn:standard.relay.metered.ca:80",
            // username: "",
            // credential: "",
    // },
    ],
}

try {
    peerConnectionA = new RTCPeerConnection(configuration);
    peerConnectionB = new RTCPeerConnection(configuration);

    // Create DataChannel on peer A and listen for it on peer B
    dataChannelA = peerConnectionA.createDataChannel("chat");
    setupDataChannel(dataChannelA, 'A');

    peerConnectionB.ondatachannel = (event) => {
        dataChannelB = event.channel;
        setupDataChannel(dataChannelB, 'B');
    };

    function setupDataChannel(channel, user) {
        channel.onopen = () => console.log(`Data channel for ${user} is open`);
        channel.onmessage = (event) => receiveMessage(user, event.data);
    }

    // Here, we are exchanging ICE candidates between peer A and peer B.
    // In this example, we are doing this directly because both peer connections are on the same page.
    // However, in a real-world application, peer connections are likely to be on different computers.
    // Therefore, instead of directly calling peerConnectionB.addIceCandidate, we would send the ICE candidate over a signalling server.
    // The signalling server would then relay the ICE candidate to peer B, which is on a different computer.
    // Upon receiving the ICE candidate from the signalling server, peer B would then add it to its peer connection.
    peerConnectionA.onicecandidate = (event) => {
        if (event.candidate) {
            peerConnectionB.addIceCandidate(event.candidate);
        }
    };
    peerConnectionB.onicecandidate = (event) => {
        if (event.candidate) {
            peerConnectionA.addIceCandidate(event.candidate);
        }
    };
} catch (err) {
    console.error('Error creating peer connections:', err);
}

// Create an offer from peer A and set up the connection
// this triggers the offer/answer exchange in an async initializer
async function startPeerConnections() {
    try {
        const offer = await peerConnectionA.createOffer();
        await peerConnectionA.setLocalDescription(offer);
        await peerConnectionB.setRemoteDescription(offer);

        const answer = await peerConnectionB.createAnswer();
        await peerConnectionB.setLocalDescription(answer);
        await peerConnectionA.setRemoteDescription(answer);

        console.log('Peer connections started');
    } catch (err) {
        console.error('Error starting peer connections:', err);
    }
}

// Run the async initializer
startPeerConnections();

// Messaging functions
function sendMessage(user) {
    const input = document.getElementById(`msg_input${user}`);
    const message = input.value;
    if (message) {
        const data = JSON.stringify({ user, message });
        if (user === 'A' && dataChannelA.readyState === "open") {
            dataChannelA.send(data);
            displayMessage('A', `A: ${message}`);
        } else if (user === 'B' && dataChannelB.readyState === "open") {
            dataChannelB.send(data);
            displayMessage('B', `B: ${message}`);
        }
        input.value = '';
    }
}

function receiveMessage(user, data) {
    const { user: sender, message } = JSON.parse(data);
    displayMessage(user, `${sender}: ${message}`);
}

function displayMessage(user, message) {
    const messageBox = document.getElementById(`messages${user}`);
    const messageElement = document.createElement('p');
    messageElement.textContent = message;
    messageBox.appendChild(messageElement);
    messageBox.scrollTop = messageBox.scrollHeight;
}