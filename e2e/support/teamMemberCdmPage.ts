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
}

function validationBar(page: Page) {
	return page.locator("#a12-validation-bar.validation-bar--error");
}

export async function expectNoSaveError(page: Page) {
	await expect(validationBar(page)).toHaveCount(0);
}

export async function expectRequiredFieldSaveError(page: Page) {
	await expect(validationBar(page)).toBeVisible();
	await expect(validationBar(page)).toContainText(/this field is required/i);
}

export function teamRows(page: Page, teamName: string) {
	return page
		.getByRole("table")
		.filter({ has: page.getByRole("columnheader", { name: "Team Name" }) })
		.getByRole("row")
		.filter({ hasText: teamName });
}

export async function createMember(page: Page): Promise<Member> {
	const lastName = uniqueValue("lastName");
	await openOverview(page);
	await page.getByRole("button", { name: "Add", exact: true }).click();
	await expect(page.getByRole("form")).toBeVisible();
	await firstNameField(page).fill(uniqueValue("firstName"));
	await lastNameField(page).fill(lastName);

	return { lastName };
}

export async function openMember(page: Page, member: Member) {
	await openOverview(page);
	const search = page.getByRole("search");
	await search.getByPlaceholder("Search").fill(member.lastName);
	await search.getByRole("button", { name: "Search", exact: true }).click();
	await page.getByText(member.lastName, { exact: true }).first().click();
	await expect(lastNameField(page)).toHaveValue(member.lastName);
}

function teamForm(page: Page) {
	return page.getByRole("form", { name: "Team" });
}

export async function addTeam(page: Page, teamName: string, location: string) {
	await page.locator(MEMBER_SCREEN_ID).getByRole("button", { name: "Add Team", exact: true }).click();
	const form = teamForm(page);
	await expect(form).toBeVisible();
	await form.getByRole("textbox", { name: "Team Name" }).fill(teamName);
	await form.getByRole("combobox", { name: "Location" }).selectOption({ label: location });
	await form.getByRole("button", { name: "Save", exact: true }).click();
	await expect(form).toBeHidden();
}
