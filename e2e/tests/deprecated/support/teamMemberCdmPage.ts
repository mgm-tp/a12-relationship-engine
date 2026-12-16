// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expect, type Page } from "@playwright/test";

import { uniqueValue } from "./contractCdmPage.js";
import { isNetworkQuiet, startTrackingNetwork } from "./utils.js";

const TEAM_MEMBER_CDM = "#section:Relationships,model:TeamMemberCDM,module:TeamMemberCDM";
const MEMBER_SCREEN_ID = "#case-Screen_for_include_cd2dd";

export interface Member {
	readonly lastName: string;
}

export async function openOverview(page: Page) {
	await page.goto(TEAM_MEMBER_CDM);
	await page.reload();
	await expect(page.getByRole("heading", { name: "TeamMember CDM Overview" })).toBeVisible();
}

function firstNameField(page: Page) {
	return page.getByRole("textbox", { name: "First Name" });
}

function lastNameField(page: Page) {
	return page.getByRole("textbox", { name: "Last Name" });
}

function hideTeamLinkField(page: Page) {
	return page.getByRole("combobox", { name: "Hide Team Link" });
}

export async function setHideTeamLink(page: Page, value: "yes" | "no") {
	await hideTeamLinkField(page).selectOption({ label: value });
}

export async function expectHideTeamLink(page: Page, value: "yes" | "no") {
	await expect(hideTeamLinkField(page).locator("option:checked")).toHaveText(value);
}

export async function saveMember(page: Page) {
	startTrackingNetwork(page);
	await page.getByRole("button", { name: "save", exact: true }).click();
	await waitUntilSaved(page);
}

async function waitUntilSaved(page: Page) {
	const network = startTrackingNetwork(page);
	await expect.poll(() => isNetworkQuiet(network), { timeout: 15_000 }).toBe(true);
	await expectNoSaveError(page);
}

async function expectNoSaveError(page: Page) {
	await expect(page.locator("#a12-validation-bar.validation-bar--error")).toHaveCount(0);
}

export function teamRows(page: Page, teamName: string) {
	return page
		.getByRole("table")
		.filter({ has: page.getByRole("columnheader", { name: "Team Name" }) })
		.getByRole("row")
		.filter({ hasText: teamName });
}

export async function expectTeamAvailableAsCandidate(page: Page, teamName: string, location: string) {
	await openTeamEditModal(page);
	const candidate = page.getByRole("dialog").getByRole("table").first().getByRole("row").filter({ hasText: teamName });
	await expect(candidate).toBeVisible();
	await expect(candidate).toContainText(location);
	await closeTeamEditModal(page);
}

async function openTeamEditModal(page: Page) {
	await page.locator(MEMBER_SCREEN_ID).getByRole("button", { name: "Edit", exact: true }).click();
	await expect(page.getByRole("heading", { name: "Edit relationship" })).toBeVisible();
}

async function closeTeamEditModal(page: Page) {
	await page.getByRole("button", { name: "OK" }).click();
	await expect(page.getByRole("heading", { name: "Edit relationship" })).not.toBeVisible();
}

export async function createMember(page: Page): Promise<Member> {
	const lastName = uniqueValue("lastName");
	await openOverview(page);
	await page.getByRole("button", { name: "Add" }).first().click();
	await firstNameField(page).fill(uniqueValue("firstName"));
	await lastNameField(page).fill(lastName);

	return { lastName };
}

export async function openMember(page: Page, member: Member) {
	await openOverview(page);
	await page.getByPlaceholder("Search").fill(member.lastName);
	await page.getByPlaceholder("Search").press("Enter");
	await page.getByRole("row").filter({ hasText: member.lastName }).click();
	await expect(lastNameField(page)).toHaveValue(member.lastName);
}

export async function addTeam(page: Page, teamName: string, location: string) {
	await page.locator(MEMBER_SCREEN_ID).getByRole("button", { name: "Add", exact: true }).click();
	await page.getByRole("textbox", { name: "Team Name" }).fill(teamName);
	await page.getByRole("combobox", { name: "Location" }).selectOption({ label: location });
	const teamForm = page.getByRole("form", { name: "Team" });
	await teamForm.getByRole("button", { name: "Save", exact: true }).click();
	await expect(teamForm).toBeHidden();
}
