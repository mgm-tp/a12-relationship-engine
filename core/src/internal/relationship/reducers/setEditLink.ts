// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com
/**
 * @packageDocumentation
 * @module relationship
 */

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import type { RelationshipActions } from "../actions.js";
import type { Relationship } from "../relationship.js";

/** @internal */
export function handleSetEditLink(
	dataHolder: Activity.DataHolder<Relationship.LinkInstance>,
	action: Action<RelationshipActions.Commands.SetEditLinkPayload>
): Activity.DataHolder<Relationship.LinkInstance> {
	const { link } = action.payload;

	const linkInstance = dataHolder.data;

	if (!linkInstance) {
		throw new Error(`dataholder with descriptor ${dataHolder.descriptor} has no data!`);
	}

	if (areLinksEqual(linkInstance.editLink, link)) {
		return dataHolder;
	}

	const updatedLinkInstance: Relationship.LinkInstance = {
		...linkInstance,
		editLink: link
	};

	return {
		...dataHolder,
		data: updatedLinkInstance
	};
}

function areLinksEqual(
	link1: Relationship.LinkWithDocument | undefined,
	link2: Relationship.LinkWithDocument | undefined
): boolean {
	return link1?.linkRef.id === link2?.linkRef.id;
}
