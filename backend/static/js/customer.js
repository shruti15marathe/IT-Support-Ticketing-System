
// =====================================================
// CUSTOMER DASHBOARD
// =====================================================

if (window.customerLoaded) {
    console.log("customer.js already loaded");
} else {

    window.customerLoaded = true;

    const customerUser = JSON.parse(localStorage.getItem("user"));

    let allCustomerTickets = [];
    let currentTicketFilter = "All";

    // ---------- Authentication ----------

    if (!customerUser || customerUser.role !== "customer") {

        window.location.href = "/login";

    } else {

        // ---------- Customer Name ----------

        document.getElementById("customerName").innerText =
            `Welcome back, ${customerUser.full_name} 👋`;


        // ---------- Ticket Modal ----------

        const ticketModal = new bootstrap.Modal(
            document.getElementById("ticketModal")
        );


        // ---------- Format Date ----------

        function formatDate(value) {

            if (!value) return "Not set";

            const date = new Date(value);

            if (isNaN(date.getTime())) return "Not set";

            const day = String(date.getUTCDate()).padStart(2, "0");

            const month = date.toLocaleString("en-IN", {
                month: "short",
                timeZone: "Asia/Kolkata"
            });

            let hours = date.getUTCHours();

            const minutes = String(date.getUTCMinutes()).padStart(2, "0");

            const period = hours >= 12 ? "PM" : "AM";

            hours = hours % 12 || 12;

            return `${month} ${day}, ${hours}:${minutes} ${period}`;
        }


        // ---------- Load Customer Tickets ----------

        async function loadCustomerTickets() {

            try {

                const response = await fetch(
                    `/customer/tickets/${customerUser.id}`
                );

                if (!response.ok) {
                    throw new Error("Failed to load tickets");
                }

                const tickets = await response.json();

                allCustomerTickets = tickets;

                // Reset selected filter
                currentTicketFilter = "All";


                // ---------- Update Statistics ----------

                document.getElementById("totalCount").innerText =
                    allCustomerTickets.length;

                document.getElementById("openCount").innerText =
                    allCustomerTickets.filter(
                        t => t.status === "Open"
                    ).length;

                document.getElementById("progressCount").innerText =
                    allCustomerTickets.filter(
                        t => t.status === "In Progress"
                    ).length;

                document.getElementById("resolvedCount").innerText =
                    allCustomerTickets.filter(
                        t => t.status === "Resolved"
                    ).length;


                // Display all tickets initially
                renderCustomerTickets();

            } catch (error) {

                console.error("Customer tickets error:", error);

                document.getElementById("ticketCards").innerHTML = `
                    <div class="empty-tickets">
                        <h5>Unable to load tickets</h5>
                        <p>Please refresh and try again.</p>
                    </div>`;
            }
        }


        // ---------- Render Customer Tickets ----------

        function renderCustomerTickets() {

            const container = document.getElementById("ticketCards");

            container.innerHTML = "";


            // Filter tickets by selected status

            const filteredTickets =
                currentTicketFilter === "All"
                    ? allCustomerTickets
                    : allCustomerTickets.filter(
                        ticket => ticket.status === currentTicketFilter
                    );


            // No tickets found

            if (filteredTickets.length === 0) {

                container.innerHTML = `
                    <div class="empty-tickets">

                        <h5>
                            No ${currentTicketFilter === "All"
                                ? ""
                                : currentTicketFilter + " "}tickets found
                        </h5>

                        <p>No tickets available in this category.</p>

                        <button
                            class="btn btn-outline-primary btn-sm"
                            onclick="showAllCustomerTickets()">

                            Show All Tickets

                        </button>

                    </div>`;

                return;
            }


            // Display filtered tickets

            filteredTickets.forEach(ticket => {

                let statusClass = "assigned";

                if (ticket.status === "Open") {

                    statusClass = "open";

                } else if (ticket.status === "In Progress") {

                    statusClass = "progress";

                } else if (
                    ticket.status === "Resolved" ||
                    ticket.status === "Closed"
                ) {

                    statusClass = "resolved";
                }


                // SLA Information

                let slaHTML = "";

                if (ticket.response_due_at) {

                    slaHTML += `
                        <span>
                            Response due:
                            <strong>
                                ${formatDate(ticket.response_due_at)}
                            </strong>
                        </span>`;
                }

                if (ticket.resolution_due_at) {

                    slaHTML += `
                        <span>
                            Resolution due:
                            <strong>
                                ${formatDate(ticket.resolution_due_at)}
                            </strong>
                        </span>`;
                }


                // SLA Status

                let slaStatus = "";

                if (ticket.resolution_due_at) {

                    const due = new Date(ticket.resolution_due_at);

                    slaStatus = due < new Date()
                        ? "🔴 Overdue"
                        : "🟢 On Track";
                }

                slaHTML += `
                    <span>
                        <strong>${slaStatus}</strong>
                    </span>`;


                // Ticket Card

                const card = document.createElement("div");

                card.className = "customer-ticket-card";

                card.innerHTML = `
                    <div class="ticket-main">

                        <div class="ticket-top">

                            <span class="ticket-number"></span>

                            <span class="badge-status ${statusClass}">
                                ${ticket.status}
                            </span>

                        </div>

                        <h4 class="ticket-subject"></h4>

                        <div class="ticket-meta">
                            Priority:
                            <strong class="ticket-priority"></strong>

                            &nbsp; | &nbsp;

                            Technician:
                            <strong class="ticket-technician"></strong>
                        </div>

                        <div class="ticket-sla">
                            ${slaHTML}
                        </div>

                    </div>

                    <button
                        class="btn btn-primary ticket-view-btn"
                        type="button">

                        View Details →

                    </button>
                `;


                // Safely insert ticket information

                card.querySelector(".ticket-number").textContent =
                    ticket.ticket_number || "";

                card.querySelector(".ticket-subject").textContent =
                    ticket.subject || "No subject";

                card.querySelector(".ticket-priority").textContent =
                    ticket.priority || "Medium";

                card.querySelector(".ticket-technician").textContent =
                    ticket.technician || "Not Assigned";


                // View Details button

                card.querySelector(".ticket-view-btn")
                    .addEventListener("click", () => {

                        viewTicket(ticket.ticket_number);

                    });


                container.appendChild(card);

            });

        }


        // ---------- Show All Tickets ----------

        function showAllCustomerTickets() {

            currentTicketFilter = "All";

            renderCustomerTickets();
        }

        window.showAllCustomerTickets = showAllCustomerTickets;


        // ---------- Open Ticket Details ----------

        function openTicket(ticket) {

            document.getElementById("vTicket").value =
                ticket.ticket_number;

            document.getElementById("vSubject").value =
                ticket.subject;

            document.getElementById("vStatus").value =
                ticket.status;

            document.getElementById("vTech").value =
                ticket.technician || "Not Assigned";

            document.getElementById("vNotes").value =
                ticket.resolution_notes || "No resolution yet";

            ticketModal.show();
        }

        window.openTicket = openTicket;


        // ---------- Raise New Ticket ----------

        async function raiseTicket() {

            const subject =
                document.getElementById("subject").value.trim();

            const description =
                document.getElementById("description").value.trim();

            const priority =
                document.getElementById("priority").value;


            if (!subject || !description) {

                alert("Please fill all fields");

                return;
            }


            try {

                const response = await fetch("/customer/create-ticket", {

                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({

                        customer_id: customerUser.id,

                        subject,

                        description,

                        priority

                    })
                });


                const result = await response.json();


                if (!response.ok || !result.success) {

                    throw new Error(
                        result.message || "Ticket creation failed"
                    );
                }


                alert(
                    `Ticket ${result.ticket_number} raised successfully`
                );


                // Clear form

                document.getElementById("subject").value = "";

                document.getElementById("description").value = "";

                document.getElementById("priority").value = "Medium";


                // Reload tickets and counts

                await loadCustomerTickets();


            } catch (error) {

                console.error("Raise ticket error:", error);

                alert("Unable to raise ticket: " + error.message);

            }
        }

        window.raiseTicket = raiseTicket;


        // ---------- Dashboard Card Click Events ----------

        const totalCard =
            document.getElementById("customerTotalCard");

        const openCard =
            document.getElementById("customerOpenCard");

        const progressCard =
            document.getElementById("customerProgressCard");

        const resolvedCard =
            document.getElementById("customerResolvedCard");


        // Total Tickets

        if (totalCard) {

            totalCard.addEventListener("click", () => {

                currentTicketFilter = "All";

                renderCustomerTickets();

            });
        }


        // Open Tickets

        if (openCard) {

            openCard.addEventListener("click", () => {

                currentTicketFilter = "Open";

                renderCustomerTickets();

            });
        }


        // In Progress Tickets

        if (progressCard) {

            progressCard.addEventListener("click", () => {

                currentTicketFilter = "In Progress";

                renderCustomerTickets();

            });
        }


        // Resolved Tickets

        if (resolvedCard) {

            resolvedCard.addEventListener("click", () => {

                currentTicketFilter = "Resolved";

                renderCustomerTickets();

            });
        }


        // Keyboard Accessibility

        [totalCard, openCard, progressCard, resolvedCard]
            .forEach(card => {

                if (!card) return;

                card.setAttribute("role", "button");

                card.setAttribute("tabindex", "0");

                card.addEventListener("keydown", event => {

                    if (
                        event.key === "Enter" ||
                        event.key === " "
                    ) {

                        event.preventDefault();

                        card.click();
                    }
                });

            });


        // ---------- Initial Load ----------

        loadCustomerTickets();

    }
}


// ---------- View Ticket Page ----------

function viewTicket(ticketNumber) {

    window.location.href =
        `/ticket/view/${encodeURIComponent(ticketNumber)}`;
}
