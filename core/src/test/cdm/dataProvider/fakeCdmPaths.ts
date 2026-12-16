// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

export function relationshipsBelow(cdm: DocumentModel | undefined, modelPath: string): Set<string> {
	if (cdm === undefined) {
		throw new Error(`a sub-path query needs the cdm to resolve ${modelPath}`);
	}

	let group: DocumentModel.Group = cdm.content.modelRoot;

	for (const name of modelPath.split("/").filter((segment) => segment !== "")) {
		const subGroup = subGroupsOf(group).find((candidate) => candidate.name === name);

		if (subGroup === undefined) {
			throw new Error(`no group ${name} below ${group.name} for ${modelPath}`);
		}

		group = subGroup;
	}

	return new Set(relationshipsIn(subGroupsOf(group)));
}

function subGroupsOf(group: DocumentModel.Group): DocumentModel.Group[] {
	return group.elements.filter((element): element is DocumentModel.Group => element.type === "Group");
}

function relationshipsIn(groups: DocumentModel.Group[]): string[] {
	return groups.flatMap((group) => {
		const relationship = group.annotations?.find(({ name }) => name === "cdm.relationship")?.value;

		return [...(typeof relationship === "string" ? [relationship] : []), ...relationshipsIn(subGroupsOf(group))];
	});
}
