// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import type React from "react";
import { useState, useContext } from "react";

import { AriaLevelContext } from "@com.mgmtp.a12.formengine/formengine-core";
import {
	OverviewTable,
	OverviewEngine,
	useOverviewEngineContext
} from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { localizableFromModel } from "@com.mgmtp.a12.utils/utils-localization";
import { LocalizerContext } from "@com.mgmtp.a12.utils/utils-localization-react";
import {
	Button,
	addPrefix,
	ButtonGroup,
	ModalOverlay,
	InputElements,
	ActionContentbox,
	ProgressIndicator,
	ContentBoxElements
} from "@com.mgmtp.a12.widgets/widgets-core";

import { toPixelString } from "../../../../view/index.js";
import {
	descriptorTableListAdd,
	descriptorTableListEdit,
	descriptorTableListEditDialogClose,
	descriptorTableListEditDialogTitle,
	descriptorTableListEditDialogCancel
} from "../../localization.js";

import type { ListItem, ListProps } from "./api.js";
import { EditDialogVetoComponent } from "./EditDialogVetoComponent.js";
import { paginationWidgetMap } from "./paginationWidgetMap.js";
import { ProgressIndicator as RelshProgressIndicator } from "./ProgressIndicator.js";
import { normalizeCssLength, omitActionColumnWidth, type LocalizedLabelConfig } from "./util.js";

/**
 * @deprecated Use {@link TableListNG:function} from the new architecture instead.
 * @legacy
 */
export interface TableListProps extends ListProps, ModelableEditDialogProps, Pick<EditDialogButtonProps, "editLabel"> {
	readonly editComponent?: React.ComponentType<Record<string, unknown>>;
	readonly editComponentProps?: Record<string, unknown>;
	readonly onBeginEdit?: () => void;
	readonly onFinishEdit?: (cancel: boolean) => void;
	readonly hasChanges?: () => boolean;
	/**
	 * Height of the inline TableList as a CSS length value, passed through directly.
	 * Leave unset for `auto`.
	 */
	readonly height?: string;
	/**
	 * The pagination of the list. `"input"` renders the `Pagination` widget with `type="input"`, which scales to
	 * any page count. Leave unset for the Overview Engine's default.
	 * Set it application-wide through `createRelationshipFormModelMap`.
	 * Unnecessary from A12 Widgets 40.0.0 (A12W-11795), where `type="input"` is the default of `Pagination`.
	 */
	readonly paginationType?: "default" | "input";
}

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export interface ModelableEditDialogProps {
	/**
	 * CSS width applied to the edit dialog modal overlay container. Accepts any CSS length
	 * (e.g. `"80%"`, `"900px"`). Replaces the previous numeric `editDialogWidth` prop.
	 */
	readonly editDialogWidth?: string;
	/**
	 * CSS max-width applied to the edit dialog modal overlay container.
	 */
	readonly editDialogMaxWidth?: string;
	/**
	 * CSS max-height applied to the edit dialog modal overlay container.
	 */
	readonly editDialogMaxHeight?: string;
	readonly editDialogTitle?: LocalizedLabelConfig;
	readonly editDialogCancelButtonLabel?: LocalizedLabelConfig;
	readonly editDialogCloseButtonLabel?: LocalizedLabelConfig;
}

/**
 * @deprecated Use {@link TableListNG:function} from the new architecture instead.
 * @legacy
 */
export function LinkTableTemplate(props: TableListProps): React.ReactNode {
	if (props.itemModels.loadingState !== "loaded") {
		return <RelshProgressIndicator variant="bright" height={200} />;
	}

	const items: ListItem[] = props.items.loadingState === "loaded" ? props.items.data : [];

	const shownItems = items.filter(
		(item) => item.mutation === undefined || item.mutation === "added" || item.mutation === "existing"
	);

	const overviewProps = {
		overviewModel: omitActionColumnWidth(props.itemModels.overviewModel),
		documentModel: props.itemModels.documentModel,
		disabled: props.disabled,
		rowStyling: props.readonly ? () => ({ interactive: !!props.rowsReadonlyInteractive }) : undefined
	};

	const onRowClick = props.onItemClick
		? (params: { documentId: string; customEvent?: string }) => {
				const item = items.find((i) => i.documentJson.id === params.documentId);

				if (item && props.onItemClick) {
					props.onItemClick(item);
				}
			}
		: undefined;

	return (
		<>
			<InputElements.Label label={props.label} />
			<div
				data-role="relationship-engine-table-list"
				style={{ height: props.height !== undefined ? normalizeCssLength(props.height) : "auto" }}>
				<OverviewEngine
					{...overviewProps}
					data={shownItems.filter((e) => e.visible).map(({ documentJson }) => documentJson)}
					eventHandlers={{ onRowClick, onPageChange: props.onPageChange }}
					thumbnails={props.thumbnails}
					widgetMap={paginationWidgetMap(props.paginationType)}>
					<OverviewTable />
					<LinkTableFooter {...props} />
					{!props.disabled && props.items.loadingState !== "loaded" ? (
						<RelshProgressIndicator variant="bright" />
					) : undefined}
					{props.disabled ? (
						<ProgressIndicator innerOverlayVariant="bright" outerOverlayVariant="bright" label="" hideLoadingCircle />
					) : undefined}
				</OverviewEngine>
			</div>
		</>
	);
}

function LinkTableFooter(props: TableListProps): React.ReactNode {
	const localizer = useContext(LocalizerContext).localizer;
	const Pagination = useOverviewEngineContext((context) => context.componentMap.Pagination);

	return (
		<div className={addPrefix("-u-flex", "-u-margin-t-sm")}>
			<ButtonGroup alignment="right">
				{!props.readonly && props.editComponent && props.editComponentProps && (
					<EditDialogButton
						{...props}
						editComponent={props.editComponent}
						editComponentProps={props.editComponentProps}
						onOpen={props.onBeginEdit || (() => {})}
						onClose={props.onFinishEdit || (() => {})}
					/>
				)}
				{!props.readonly && props.onAddItem && (
					<Button
						label={props.addLabel ?? localizer(descriptorTableListAdd())}
						onClick={props.onAddItem}
						disabled={props.disabled}
					/>
				)}
			</ButtonGroup>
			{props.onPageChange && props.pagination && props.pagination.pageCount > 1 && (
				<Pagination
					onChange={props.onPageChange}
					pageCount={props.pagination.pageCount}
					pageSize={props.pagination.pageSize}
					pageNumber={props.pagination.pageNumber}
				/>
			)}
		</div>
	);
}

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export interface EditDialogButtonProps extends ModelableEditDialogProps {
	readonly editComponent: React.ComponentType<Record<string, unknown>>;
	readonly editComponentProps: Record<string, unknown>;
	readonly onOpen: () => void;
	readonly onClose: (cancel: boolean) => void;
	readonly hasChanges?: () => boolean;
	readonly localizableKeyPrefix: string;
	readonly disabled?: boolean;
	readonly editLabel?: string;
}

function EditDialogButton(props: EditDialogButtonProps): React.ReactNode {
	const [opened, setOpened] = useState(false);
	const [veto, setVeto] = useState(false);

	const localizer = useContext(LocalizerContext).localizer;

	return (
		<>
			<Button
				label={props.editLabel ?? localizer(descriptorTableListEdit())}
				onClick={() => {
					props.onOpen();
					setOpened(true);
				}}
				disabled={props.disabled}
			/>
			{opened && (
				<EditDialog
					onClose={() => {
						props.onClose(false);
						setOpened(false);
					}}
					onCancel={() => {
						if (props.hasChanges?.()) {
							setVeto(true);
						} else {
							props.onClose(true);
							setOpened(false);
						}
					}}
					editDialogWidth={props.editDialogWidth}
					editDialogMaxWidth={props.editDialogMaxWidth}
					editDialogMaxHeight={props.editDialogMaxHeight}
					editDialogTitle={props.editDialogTitle}
					editDialogCancelButtonLabel={props.editDialogCancelButtonLabel}
					editDialogCloseButtonLabel={props.editDialogCloseButtonLabel}
					localizableKeyPrefix={props.localizableKeyPrefix}>
					<props.editComponent {...props.editComponentProps} />
				</EditDialog>
			)}
			{veto && (
				<EditDialogVetoComponent
					onAbort={() => setVeto(false)}
					onDiscard={() => {
						props.onClose(true);
						setVeto(false);
						setOpened(false);
					}}></EditDialogVetoComponent>
			)}
		</>
	);
}

interface EditDialogProps extends ModelableEditDialogProps {
	readonly onClose: () => void;
	readonly onCancel: () => void;
	readonly localizableKeyPrefix: string;
	readonly children?: React.ReactNode;
}
function EditDialog(props: EditDialogProps) {
	const localizer = useContext(LocalizerContext).localizer;

	const header = (
		<ContentBoxElements.Title
			text={
				localizer(
					localizableFromModel(
						`${props.localizableKeyPrefix}.table-list.edit-dialog.title`,
						props.editDialogTitle?.label
					),
					descriptorTableListEditDialogTitle()
				) ?? ""
			}
			ariaLevel={1}
		/>
	);
	const footer = (
		<ContentBoxElements.Footer>
			<ButtonGroup alignment="right">
				<Button
					secondary
					destructive
					label={
						localizer(
							localizableFromModel(
								`${props.localizableKeyPrefix}.table-list.edit-dialog.cancel`,
								props.editDialogCancelButtonLabel?.label
							),
							descriptorTableListEditDialogCancel()
						) ?? ""
					}
					onClick={props.onCancel}
				/>
				<Button
					primary
					label={
						localizer(
							localizableFromModel(
								`${props.localizableKeyPrefix}.table-list.edit-dialog.close`,
								props.editDialogCloseButtonLabel?.label
							),
							descriptorTableListEditDialogClose()
						) ?? ""
					}
					onClick={props.onClose}
				/>
			</ButtonGroup>
		</ContentBoxElements.Footer>
	);

	return (
		<ModalOverlay
			onClose={props.onClose}
			closeOnEsc
			closeOnOutsideClick
			containerAttributes={{
				style: {
					width: toPixelString(props.editDialogWidth),
					maxWidth: toPixelString(props.editDialogMaxWidth ?? props.editDialogWidth),
					maxHeight: toPixelString(props.editDialogMaxHeight)
				}
			}}>
			<ActionContentbox padding="24px" headingElements={header} footer={footer}>
				<AriaLevelContext.Provider value={{ ariaLevel: 2 }}>{props.children}</AriaLevelContext.Provider>
			</ActionContentbox>
		</ModalOverlay>
	);
}
