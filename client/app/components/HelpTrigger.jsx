import { get } from "lodash";
import React from "react";
import PropTypes from "prop-types";
import cx from "classnames";
import Tooltip from "@/components/Tooltip";
import Drawer from "antd/lib/drawer";
import PlainButton from "@/components/PlainButton";
import CloseOutlinedIcon from "@ant-design/icons/CloseOutlined";
import DynamicComponent, { registerComponent } from "@/components/DynamicComponent";
import { HELP_ARTICLES, getHelpArticle } from "@/components/helpContent";

import "./HelpTrigger.less";

// Maps every help type to the title that is used as the tooltip text.
export const TYPES = Object.keys(HELP_ARTICLES).reduce((types, type) => {
  types[type] = [type, HELP_ARTICLES[type].title];
  return types;
}, {});

const HelpTriggerPropTypes = {
  type: PropTypes.string,
  title: PropTypes.node,
  className: PropTypes.string,
  showTooltip: PropTypes.bool,
  children: PropTypes.node,
};

const HelpTriggerDefaultProps = {
  type: null,
  title: null,
  className: null,
  showTooltip: true,
  children: <i className="fa fa-question-circle" aria-hidden="true" />,
};

function HelpArticle({ article }) {
  return (
    <div className="help-article">
      <h3 className="help-article-title">{article.title}</h3>
      {article.sections.map((section) => (
        <section key={section.heading} className="help-article-section">
          <h4>{section.heading}</h4>
          {section.text && <p>{section.text}</p>}
          {section.list && (
            <ul>
              {section.list.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}

HelpArticle.propTypes = {
  article: PropTypes.shape({
    title: PropTypes.string.isRequired,
    sections: PropTypes.array.isRequired,
  }).isRequired,
};

// A help button that opens a side panel with help text that lives inside the
// application, so nothing here ever navigates away from the project.
export class HelpTriggerComponent extends React.Component {
  static propTypes = HelpTriggerPropTypes;

  static defaultProps = HelpTriggerDefaultProps;

  state = {
    visible: false,
  };

  openDrawer = (event) => {
    event.preventDefault();
    this.setState({ visible: true });
  };

  closeDrawer = (event) => {
    if (event) {
      event.preventDefault();
    }
    this.setState({ visible: false });
  };

  render() {
    const { type, title, className, showTooltip, children } = this.props;
    const article = getHelpArticle(type);
    const tooltip = get(TYPES, `${type}[1]`, title) || article.title;

    return (
      <React.Fragment>
        <Tooltip title={showTooltip ? tooltip : null}>
          <PlainButton className={cx("help-trigger", className)} onClick={this.openDrawer} aria-label={tooltip}>
            {children}
          </PlainButton>
        </Tooltip>
        <Drawer
          placement="right"
          closable={false}
          onClose={this.closeDrawer}
          visible={this.state.visible}
          className="help-drawer"
          destroyOnClose
          width={420}
        >
          <div className="help-drawer-menu">
            <Tooltip title="Close" placement="bottom">
              <PlainButton onClick={this.closeDrawer} aria-label="Close help">
                <CloseOutlinedIcon />
              </PlainButton>
            </Tooltip>
          </div>
          <HelpArticle article={article} />
        </Drawer>
      </React.Fragment>
    );
  }
}

registerComponent("HelpTrigger", HelpTriggerComponent);

export default function HelpTrigger(props) {
  return <DynamicComponent {...props} name="HelpTrigger" />;
}

HelpTrigger.propTypes = HelpTriggerPropTypes;
HelpTrigger.defaultProps = HelpTriggerDefaultProps;
