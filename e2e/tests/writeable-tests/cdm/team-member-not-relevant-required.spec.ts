// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect } from "@playwright/test";

import { seed } from "../../../support/command.js";
import {
	addTeam,
	createMember,
	expectHideTeamLink,
	expectNoSaveError,
	expectRequiredFieldSaveError,
	openMember,
	saveMember,
	setHideTeamLink,
	teamRows
} from "../../../support/teamMemberCdmPage.js";

test.describe("TeamMember CDM - not relevant related document (new architecture)", () => {
	test.beforeAll(seed);

	test("hiding the team link blocks save with a required-field error (A12-19167, documents a known architectural gap)", async ({
		page
	}) => {
		const teamName = `Platform Engineering ${Date.now()}`;
		const location = "Munich";

		const member = await createMember(page);
		await addTeam(page, teamName, location);
		await expect(teamRows(page, teamName)).toHaveCount(1);
		await expect(teamRows(page, teamName)).toContainText(location);
		await saveMember(page);
		await expectNoSaveError(page);

		await openMember(page, member);
		await expect(teamRows(page, teamName)).toHaveCount(1);
		await setHideTeamLink(page, "yes");
		await expectHideTeamLink(page, "yes");
		await saveMember(page);

		// Intentional, not inverted: new-arch's shared Form Engine has no hook to filter the document before `validateFull` like legacy's hand-rolled wiring does, so this documents the current/expected failure (A12RE-387).
		await expectRequiredFieldSaveError(page);
		await expect(teamRows(page, teamName)).toHaveCount(1);
	});
});
