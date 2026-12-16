// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect } from "@playwright/test";

import { seed } from "../../../../support/command.js";
import {
	addTeam,
	createMember,
	expectHideTeamLink,
	expectTeamAvailableAsCandidate,
	openMember,
	saveMember,
	setHideTeamLink,
	teamRows
} from "../../support/teamMemberCdmPage.js";

test.describe("TeamMember CDM - not relevant related document passes full validation", () => {
	test.beforeAll(seed);

	test("hiding the team link saves without a required-field error and keeps the team's own data", async ({ page }) => {
		const teamName = `Platform Engineering ${Date.now()}`;
		const location = "Munich";

		const member = await createMember(page);
		await addTeam(page, teamName, location);
		await expect(teamRows(page, teamName)).toHaveCount(1);
		await saveMember(page);

		await openMember(page, member);
		await setHideTeamLink(page, "yes");
		await expectHideTeamLink(page, "yes");

		await saveMember(page);
		await openMember(page, member);
		await expect(teamRows(page, teamName)).toHaveCount(0);

		// The link is deleted server-side, so the Team reappears only in the candidate search.
		await expectTeamAvailableAsCandidate(page, teamName, location);
	});
});
