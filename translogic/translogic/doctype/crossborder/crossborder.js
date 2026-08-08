// Copyright (c) 2026, David Gitau and contributors
// For license information, please see license.txt

frappe.ui.form.on("Crossborder", {
	refresh(frm) {
		frm.trigger("setup_custom_actions");
		frm.trigger("update_overall_status");
		frm.trigger("render_scan_panel");
	},

	onload(frm) {
		frm.trigger("setup_scanner_listener");
	},

	setup_custom_actions(frm) {
		frm.clear_custom_buttons();

		if (frm.doc.docstatus === 2) return;

		let active_stop = (frm.doc.route_stops || []).find(
			(stop) => stop.status === "In Progress",
		);
		let next_stop = (frm.doc.route_stops || []).find((stop) => stop.status === "Pending");

		if (active_stop) {
			let action_name =
				active_stop.type === "Loading" ? "Finish Loading" : "Finish Offloading";
			frm.add_custom_button(`${action_name} at ${active_stop.location}`, () => {
				frm.events.complete_stop_action(frm, active_stop);
			}).addClass("btn-danger");

			frm.add_custom_button(`Scan Barcode / QR (${active_stop.location})`, () => {
				frm.events.open_scan_dialog(frm, active_stop);
			}).addClass("btn-primary");
		} else if (next_stop) {
			let action_name = next_stop.type === "Loading" ? "Start Loading" : "Start Offloading";
			frm.add_custom_button(`${action_name} at ${next_stop.location}`, () => {
				frm.events.start_stop_action(frm, next_stop);
			}).addClass("btn-primary");
		}
	},

	start_stop_action(frm, stop) {
		frm.call("start_route_action", { route_rowname: stop.name })
			.then(() => {
				frappe.show_alert({
					message: __(`Started ${stop.type} at ${stop.location}`),
					indicator: "orange",
				});
				frm.reload_doc();
			})
			.catch((e) => {
				frappe.msgprint(
					e._server_messages && e._server_messages.length
						? e._server_messages[0]
						: e.message,
				);
			});
	},

	complete_stop_action(frm, stop) {
		frm.call("end_route_action", { route_rowname: stop.name })
			.then(() => {
				frappe.show_alert({
					message: __(`Completed ${stop.type} at ${stop.location}`),
					indicator: "green",
				});
				frm.reload_doc();
			})
			.catch((e) => {
				frappe.msgprint(
					e._server_messages && e._server_messages.length
						? e._server_messages[0]
						: e.message,
				);
			});
	},

	send_stage_notifications(frm, stop, items) {
		frappe.call({
			method: "translogic.translogic.doctype.crossborder.crossborder.send_stage_notifications",
			args: {
				crossborder_name: frm.doc.name,
				stop_type: stop.type,
				location: stop.location,
				items: items,
			},
			callback: function (r) {
				frappe.show_alert({
					message: __(`Notifications sent for ${stop.type} at ${stop.location}`),
					indicator: "green",
				});
			},
		});
	},

	update_overall_status(frm) {
		let stops = frm.doc.route_stops || [];
		if (stops.length === 0) {
			frm.set_value("status", "New");
			frm.set_value("current_action", "");
			return;
		}

		let all_completed = stops.every((s) => s.status === "Completed");
		let active_stop = stops.find((s) => s.status === "In Progress");

		let calculated_status;
		let current_action = "";

		if (all_completed) {
			calculated_status = "Offloaded";
		} else if (active_stop) {
			calculated_status = "In Transit";
			current_action = `${active_stop.type} at ${active_stop.location}`;
		} else {
			calculated_status = "In Transit";
			let next_stop = stops.find((s) => s.status === "Pending");
			if (next_stop) {
				current_action = `${next_stop.type} at ${next_stop.location}`;
			}
		}

		if (frm.doc.status !== calculated_status) {
			frm.set_value("status", calculated_status);
		}
		if (frm.doc.current_action !== current_action) {
			frm.set_value("current_action", current_action);
		}
	},

	render_scan_panel(frm) {
		if (!frm.fields_dict.scan_area) return;

		let stops = frm.doc.route_stops || [];
		let active_stop = stops.find((s) => s.status === "In Progress");
		let next_stop = stops.find((s) => s.status === "Pending");

		let html = `<div class="scan-panel" style="padding:10px;border-radius:8px;background:#f8fafc;border:1px solid #e2e8f0;">
			<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px;">`;

		if (active_stop) {
			html += `<span class="badge badge-success">● ${__("Scanning")}</span>
				<span class="text-muted">${__(active_stop.type)} @ <b>${__(active_stop.location)}</b></span>
				<span class="text-muted small">— ${__("keyboard scanner live")}</span>`;
		} else if (next_stop) {
			html += `<span class="badge badge-secondary">${__("Next:")} ${__(next_stop.type)} @ ${__(next_stop.location)}</span>`;
		} else if (stops.length) {
			html += `<span class="badge badge-secondary">${__("All route stops completed")}</span>`;
		} else {
			html += `<span class="badge badge-secondary">${__("No route stops defined")}</span>`;
		}

		html += `<span id="scan-last-result" class="text-muted small" style="margin-left:auto;"></span>
		</div></div>`;

		frm.fields_dict.scan_area.$wrapper.html(html);
	},

	setup_scanner_listener(frm) {
		if (window.crossborder_scanner_initialized) return;
		window.crossborder_scanner_initialized = true;

		let buffer = "";
		let last_key_time = Date.now();

		$(document)
			.off("keydown.crossborder_scanner")
			.on("keydown.crossborder_scanner", (e) => {
				if (!cur_frm || cur_frm.doctype !== "Crossborder" || cur_frm.is_new()) return;

				let active_stop = (cur_frm.doc.route_stops || []).find(
					(stop) => stop.status === "In Progress",
				);
				if (!active_stop) return;

				let currentTime = Date.now();
				if (currentTime - last_key_time > 100) {
					buffer = "";
				}
				last_key_time = currentTime;

				if (e.key === "Enter") {
					if (buffer.length > 2) {
						cur_frm.events.process_scanned_code(cur_frm, active_stop, buffer);
						buffer = "";
						e.preventDefault();
					}
				} else if (e.key.length === 1) {
					buffer += e.key;
				}
			});
	},

	open_scan_dialog(frm, active_stop) {
		let dialog = new frappe.ui.Dialog({
			title: __(`Scan Items - ${active_stop.type} at ${active_stop.location}`),
			fields: [
				{
					fieldtype: "HTML",
					fieldname: "camera_html",
				},
				{
					label: "Manual / Hardware Scanner Input",
					fieldtype: "Data",
					fieldname: "barcode_input",
					placeholder: "Scan barcode or paste QR URL...",
				},
			],
			primary_action_label: "Process Scan",
			primary_action(data) {
				if (data.barcode_input) {
					frm.events.process_scanned_code(frm, active_stop, data.barcode_input);
					dialog.set_value("barcode_input", "");
				}
			},
		});

		dialog.show();

		let html_container = dialog.get_field("camera_html").$wrapper;
		html_container.html(`
			<div style="text-align: center; margin-bottom: 15px;">
				<video id="crossborder_scanner_video" style="width: 100%; max-height: 250px; background: #000; border-radius: 8px;"></video>
			</div>
		`);

		let video_elem = html_container.find("#crossborder_scanner_video")[0];
		let stream_obj = null;

		if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
			navigator.mediaDevices
				.getUserMedia({ video: { facingMode: "environment" } })
				.then((stream) => {
					stream_obj = stream;
					video_elem.srcObject = stream;
					video_elem.play();
				})
				.catch(() => {
					html_container
						.find("video")
						.replaceWith(
							`<div class="alert alert-warning">${__("Camera access unavailable or denied.")}</div>`,
						);
				});
		}

		dialog.onhide = () => {
			if (stream_obj) {
				stream_obj.getTracks().forEach((track) => track.stop());
			}
		};
	},

	process_scanned_code(frm, active_stop, raw_code) {
		if (!raw_code) return;
		let code = String(raw_code).trim();
		if (!code) return;

		frappe.call({
			method: "scan_item",
			doc: frm.doc,
			args: { code },
			callback: (r) => {
				frappe.show_alert({
					message: __(`Item scanned: ${code}`),
					indicator: "green",
				});
				if ($("#scan-last-result").length) {
					$("#scan-last-result").text(__("✓ " + code));
				}
				setTimeout(() => frm.reload_doc(), 400);
			},
			error: (e) => {
				let msg =
					e._server_messages && e._server_messages.length
						? e._server_messages[0].replace(/<[^>]*>/g, "")
						: e.message || __("Unknown error");
				frappe.msgprint({
					title: __("Scan Error"),
					indicator: "red",
					message: __(`No item matching <b>${code}</b>: ${msg}`),
				});
				if ($("#scan-last-result").length) {
					$("#scan-last-result").text(__("✗ " + msg));
				}
			},
		});
	},
});

frappe.ui.form.on("Crossborder Route Stop", {
	status(frm, cdt, cdn) {
		frm.trigger("setup_custom_actions");
		frm.trigger("update_overall_status");
		frm.trigger("render_scan_panel");
	},
	type(frm, cdt, cdn) {
		frm.trigger("setup_custom_actions");
		frm.trigger("update_overall_status");
	},
	location(frm, cdt, cdn) {
		frm.trigger("setup_custom_actions");
		frm.trigger("update_overall_status");
	},
});
