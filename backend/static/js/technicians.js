
if (window.technicianLoaded) {
    console.log("technicians.js already loaded");
} else {
    window.technicianLoaded = true;

    const techUser = JSON.parse(localStorage.getItem("user"));

    if (!techUser || techUser.role !== "technician") {
        window.location.href = "/login";
    } else {

        // -----------------------------
        // INITIAL SETUP
        // -----------------------------

        document.getElementById("techName").innerText =
            `Welcome, ${techUser.full_name}`;

        const ticketModal = new bootstrap.Modal(
            document.getElementById("ticketModal")
        );

        let allTickets = [];
        let currentFilter = "All";

        const table = document.getElementById("ticketRows");

        // -----------------------------
        // HELPER FUNCTIONS
        // -----------------------------

        function escapeHtml(value) {
            return String(value ?? "").replace(/[&<>"']/g, char => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            })[char]);
        }

        function formatDate(value) {
            if (!value) return "Not set";

            const date = new Date(value);

            if (isNaN(date.getTime())) return "Not set";

            return date.toLocaleString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
                hour12: true,
                timeZone: "Asia/Kolkata"
            }).replace(",", "");
        }

        // -----------------------------
        // LOAD TICKETS
        // -----------------------------

        async function loadTickets() {
            try {
                const response = await fetch(
                    `/technician/tickets/${techUser.id}`
                );

                if (!response.ok) {
                    throw new Error("Failed to load tickets");
                }

                allTickets = await response.json();

                if (!Array.isArray(allTickets)) {
                    throw new Error("Invalid ticket data received");
                }

                // Assigned = all tickets assigned to this technician
                document.getElementById("assignedCount").innerText =
                    allTickets.length;

                document.getElementById("progressCount").innerText =
                    allTickets.filter(t => t.status === "In Progress").length;

                document.getElementById("resolvedCount").innerText =
                    allTickets.filter(t => t.status === "Resolved").length;

                renderTickets();

            } catch (error) {
                console.error("Ticket loading error:", error);

                table.innerHTML = `
                    <tr>
                        <td colspan="5"
                            class="text-center text-danger py-4">
                            Unable to load tickets.
                        </td>
                    </tr>
                `;
            }
        }

        // -----------------------------
        // FILTER TICKETS
        // -----------------------------

        function renderTickets() {

            let filteredTickets = allTickets;

            if (currentFilter !== "All") {
                filteredTickets = allTickets.filter(ticket =>
                    ticket.status === currentFilter
                );
            }

            const title = document.getElementById("ticketListTitle");
            const subtitle = document.getElementById("ticketListSubtitle");

            if (title && subtitle) {
                if (currentFilter === "All") {
                    title.innerText = "Recent Assigned Tickets";
                    subtitle.innerText = "All tickets currently assigned to you.";
                } else {
                    title.innerText = `${currentFilter} Tickets`;
                    subtitle.innerText =
                        `Showing tickets with ${currentFilter} status.`;
                }
            }

            table.innerHTML = "";

            if (filteredTickets.length === 0) {
                table.innerHTML = `
                    <tr>
                        <td colspan="5"
                            class="text-center text-secondary py-4">
                            No ${currentFilter === "All" ? "" : currentFilter.toLowerCase() + " "}
                            tickets found.
                        </td>
                    </tr>
                `;
                return;
            }

            filteredTickets.forEach(ticket => {

                const priority = ticket.priority || "Medium";
                const priorityClass = priority.toLowerCase();

                const row = document.createElement("tr");

                row.innerHTML = `
                    <td>
                        <strong>${escapeHtml(ticket.ticket_number)}</strong>
                    </td>

                    <td>${escapeHtml(ticket.subject)}</td>

                    <td>
                        <span class="priority-badge ${escapeHtml(priorityClass)}">
                            ${escapeHtml(priority)}
                        </span>
                    </td>

                    <td>
                        <select class="form-select form-select-sm ticket-status-select">
                            <option value="Assigned">Assigned</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Resolved">Resolved</option>
                        </select>
                    </td>

                    <td>
                        <button class="btn-view" type="button">
                            View
                        </button>
                    </td>
                `;

                const statusSelect = row.querySelector(".ticket-status-select");
                statusSelect.value = ticket.status;

                statusSelect.addEventListener("change", () => {
                    quickStatus(ticket.ticket_number, statusSelect.value);
                });

                row.querySelector(".btn-view").addEventListener("click", () => {
                    openTicket(ticket.ticket_number);
                });

                table.appendChild(row);
            });
        }

        // -----------------------------
        // KPI CARD FILTER EVENTS
        // -----------------------------

        function setFilter(filter) {
            currentFilter = filter;
            renderTickets();
        }

        function attachFilter(cardId, filter) {
            const card = document.getElementById(cardId);

            if (!card) return;

            card.addEventListener("click", () => setFilter(filter));

            card.addEventListener("keydown", event => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setFilter(filter);
                }
            });
        }

        attachFilter("assignedCard", "All");
        attachFilter("progressCard", "In Progress");
        attachFilter("resolvedCard", "Resolved");

        // -----------------------------
        // OPEN TICKET DETAILS
        // -----------------------------

        async function openTicket(ticketNumber) {
            try {
                const response = await fetch(
                    `/ticket/${encodeURIComponent(ticketNumber)}`
                );

                if (!response.ok) {
                    throw new Error("Ticket not found");
                }

                const ticket = await response.json();

                document.getElementById("mTicket").value =
                    ticket.ticket_number || "";

                document.getElementById("mSubject").value =
                    ticket.subject || "";

                document.getElementById("mPriority").value =
                    ticket.priority || "";

                document.getElementById("mDescription").value =
                    ticket.description || "";

                document.getElementById("mStatus").value =
                    ticket.status || "Assigned";

                document.getElementById("mResolution").value =
                    ticket.resolution_notes || "";

                ticketModal.show();

                await loadTechComments(ticket.ticket_number);

            } catch (error) {
                console.error("Open ticket error:", error);
                alert("Unable to load ticket.");
            }
        }

        window.openTicket = openTicket;

        // -----------------------------
        // UPDATE TICKET STATUS
        // -----------------------------

        async function quickStatus(ticketNumber, status) {
            try {
                const response = await fetch("/technician/status", {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        ticket_number: ticketNumber,
                        status: status
                    })
                });

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(result.message || "Unable to update status");
                }

                await loadTickets();

            } catch (error) {
                console.error("Status update error:", error);
                alert(error.message || "Unable to update status.");
                await loadTickets();
            }
        }

        window.quickStatus = quickStatus;

        // -----------------------------
        // SAVE STATUS AND RESOLUTION NOTES
        // -----------------------------

        document.getElementById("saveStatusBtn").onclick = async () => {

            const ticketNumber =
                document.getElementById("mTicket").value;

            const status =
                document.getElementById("mStatus").value;

            const resolution_notes =
                document.getElementById("mResolution").value;

            try {
                const response = await fetch(
                    `/ticket/${encodeURIComponent(ticketNumber)}`,
                    {
                        method: "PUT",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            status,
                            resolution_notes
                        })
                    }
                );

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(result.message || "Update failed");
                }

                ticketModal.hide();
                await loadTickets();

            } catch (error) {
                console.error("Ticket update error:", error);
                alert(error.message || "Unable to update ticket.");
            }
        };

        // -----------------------------
        // LOAD TECHNICIAN COMMENTS
        // -----------------------------

        async function loadTechComments(ticketNumber) {

            const list = document.getElementById("techCommentList");

            if (!list) return;

            try {
                const response = await fetch(
                    `/ticket/comments/${encodeURIComponent(ticketNumber)}`
                );

                if (!response.ok) {
                    throw new Error("Unable to load comments");
                }

                const data = await response.json();

                list.innerHTML = "";

                if (!data.length) {
                    list.innerHTML = `
                        <p class="text-secondary mb-0">
                            No comments yet.
                        </p>
                    `;
                    return;
                }

                data.forEach(comment => {
                    const item = document.createElement("div");

                    item.className = "border rounded p-2 mb-2";

                    item.innerHTML = `
                        <strong>${escapeHtml(comment.full_name)}</strong>
                        <small class="text-secondary">
                            (${escapeHtml(comment.role)})
                        </small>
                        <div>${escapeHtml(comment.comment)}</div>
                        <small class="text-secondary d-block mt-1">
                            ${escapeHtml(formatDate(comment.created_at))}
                        </small>
                    `;

                    list.appendChild(item);
                });

            } catch (error) {
                console.error("Comment loading error:", error);
                list.innerHTML = `
                    <p class="text-danger mb-0">
                        Unable to load comments.
                    </p>
                `;
            }
        }

        window.loadTechComments = loadTechComments;

        // -----------------------------
        // SEND TECHNICIAN COMMENT
        // -----------------------------

        const techSendBtn = document.getElementById("techSendComment");

        if (techSendBtn) {
            techSendBtn.onclick = async () => {

                const commentInput =
                    document.getElementById("techNewComment");

                const comment = commentInput?.value.trim();

                if (!comment) return;

                const ticketNumber =
                    document.getElementById("mTicket").value;

                try {
                    const response = await fetch("/ticket/comments", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            ticket_number: ticketNumber,
                            user_id: techUser.id,
                            comment: comment
                        })
                    });

                    const result = await response.json();

                    if (!response.ok || result.success === false) {
                        throw new Error(result.message || "Unable to send comment");
                    }

                    commentInput.value = "";
                    await loadTechComments(ticketNumber);

                } catch (error) {
                    console.error("Comment sending error:", error);
                    alert(error.message || "Unable to send comment.");
                }
            };
        }

        // -----------------------------
        // INITIAL LOAD
        // -----------------------------

        loadTickets();
    }
}
