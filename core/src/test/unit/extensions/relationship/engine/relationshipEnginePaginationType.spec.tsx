// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { render, screen } from "@testing-library/react";
import { test, expect, describe } from "vitest";

import type { Relationship } from "../../../../../internal/relationship/index.js";
import RelationshipEngine, {
	type Adapters
} from "../../../../../internal/relationship/ui/engine/RelationshipEngine.js";
import { TestWrapper } from "../../../../utils/rtl/testWrapper.js";

interface ProbeAdapterProps {
	readonly templateComponentProps: {
		readonly paginationType?: string;
		readonly editComponentProps?: { readonly paginationType?: string };
	};
}

function ProbeAdapter(props: ProbeAdapterProps): React.ReactNode {
	const editComponentProps = props.templateComponentProps.editComponentProps;

	return (
		<>
			<p>paginationType: {props.templateComponentProps.paginationType ?? "unset"}</p>
			{editComponentProps && <p>editComponentProps.paginationType: {editComponentProps.paginationType ?? "unset"}</p>}
		</>
	);
}

const PROBE_ADAPTERS: Adapters = { List: ProbeAdapter, MultiSelection: ProbeAdapter, SingleSelection: ProbeAdapter };

function component(name: string): Relationship.ComponentConfiguration {
	return { id: name, name, models: [] };
}

describe("com.mgmtp.a12.relationshipengine-core.relationship-engine.RelationshipEngine paginationType", () => {
	test.each(["DualPaneSelection", "TableList"])("passes the pagination type to the %s", (name) => {
		render(
			<TestWrapper>
				<RelationshipEngine
					activityId="activity"
					instanceId="instance"
					components={[component(name)]}
					adapters={PROBE_ADAPTERS}
					paginationType="input"
				/>
			</TestWrapper>
		);

		expect(screen.getByText("paginationType: input")).toBeInTheDocument();
	});

	test("leaves the pagination type unset, when the application does not set it", () => {
		render(
			<TestWrapper>
				<RelationshipEngine
					activityId="activity"
					instanceId="instance"
					components={[component("DualPaneSelection")]}
					adapters={PROBE_ADAPTERS}
				/>
			</TestWrapper>
		);

		expect(screen.getByText("paginationType: unset")).toBeInTheDocument();
	});

	test("does not pass the pagination type to the DropDownSelection", () => {
		render(
			<TestWrapper>
				<RelationshipEngine
					activityId="activity"
					instanceId="instance"
					components={[component("DropDownSelection")]}
					adapters={PROBE_ADAPTERS}
					paginationType="input"
				/>
			</TestWrapper>
		);

		expect(screen.getByText("paginationType: unset")).toBeInTheDocument();
	});

	test("passes the pagination type to the DualPaneSelection nested in the TableList's edit dialog (A12-18067)", () => {
		const editDualPane = component("DualPaneSelection");
		const tableListWithEditDialog: Relationship.ComponentConfiguration = {
			...component("TableList"),
			props: { editComponent: editDualPane.id }
		};

		render(
			<TestWrapper>
				<RelationshipEngine
					activityId="activity"
					instanceId="instance"
					components={[tableListWithEditDialog, editDualPane]}
					adapters={PROBE_ADAPTERS}
					paginationType="input"
				/>
			</TestWrapper>
		);

		expect(screen.getByText("editComponentProps.paginationType: input")).toBeInTheDocument();
	});
});
