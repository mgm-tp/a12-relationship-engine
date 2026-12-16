// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { NEW_INSTANCE_IDENTIFIER } from "@com.mgmtp.a12.client/client-core";

import {
	isLinkRelatedChange,
	isDocumentRelatedChange
} from "../../../internal/documentGraph/core/changeLog/changeLogImpl.js";

import { seedContract, contractScene, linkCoInsurer, addCoInsurerLink, changeCoInsuredSince } from "./contractScene.js";
import { Session } from "./saveLifecycleHarness.js";
import { newServer } from "./saveLifecycleScene.js";

type Seed = ReturnType<typeof seedContract>;

export interface Scenario {
	readonly name: string;
	readonly root: "new" | "existing";
	readonly change: (session: Session, seed: Seed) => Promise<void> | void;
}

export const scenarios: Scenario[] = [
	{ name: "existing root, link add", root: "existing", change: linkUnlinkedPartner },
	{ name: "new root, link add", root: "new", change: linkUnlinkedPartner },
	{
		name: "existing root, link document edit",
		root: "existing",
		change: (session) => changeCoInsuredSince(session, 1, "2021-06-01")
	},
	{ name: "existing root, link add with its path unloaded", root: "existing", change: linkUnlinkedPartnerUnloaded }
];

export async function openScenario(scenario: Scenario): Promise<Session> {
	const server = newServer(contractScene);
	const seed = seedContract(server);
	const instance = scenario.root === "new" ? NEW_INSTANCE_IDENTIFIER : seed.contract;
	const session = await Session.open(server, contractScene, instance);
	await scenario.change(session, seed);

	return session;
}

export function pendingChanges(session: Session): string[] {
	return session.data.changeLog.changes
		.filter((change) => isDocumentRelatedChange(change) || isLinkRelatedChange(change))
		.map((change) => `${change.kind} ${"docRef" in change ? change.docRef : change.linkId}`);
}

export function placeholdersIn(session: Session): string[] {
	const { documentGraph, cddState } = session.data;
	const ids = [
		...Object.keys(documentGraph.documents.byDocRef),
		...Object.keys(documentGraph.links.byId),
		`rootDocRef ${cddState.rootDocRef}`
	];

	return ids.filter((id) => id.includes("_NEW_") || id.includes(NEW_INSTANCE_IDENTIFIER));
}

function linkUnlinkedPartner(session: Session, seed: Seed): Promise<void> {
	return linkCoInsurer(session, seed.unlinkedPartner);
}

function linkUnlinkedPartnerUnloaded(session: Session, seed: Seed): void {
	addCoInsurerLink(session, seed.unlinkedPartner);
}
