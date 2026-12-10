import { formatImageUrl } from '../../utils/imageUtils';
import EditableText from './EditableText';
import './SydneyHighlight.css';

const SydneyHighlight = ({ componentId, title, description, image, miniImage, brandColor, isPreview }) => {
    return (
        <div className="sydney-highlight">
            {image && (
                <div className="sydney-highlight-image-wrapper">
                    <img src={formatImageUrl(image)} alt="" className="sydney-highlight-main-img" />
                </div>
            )}
            <div className="sydney-highlight-content">
                {(title || isPreview) && <EditableText
                    tag="h2"
                    className="sydney-highlight-title"
                    value={title}
                    componentId={componentId}
                    field="title"
                    placeholder={isPreview ? 'Highlight title' : ''}
                />}
                {(description || isPreview) && <EditableText
                    tag="p"
                    className="sydney-highlight-description"
                    value={description}
                    componentId={componentId}
                    field="description"
                    placeholder={isPreview ? 'Highlight description' : ''}
                />}
                <div className="sydney-highlight-footer">
                    <button className="sydney-highlight-link" style={{ color: brandColor, borderBottomColor: brandColor }}>
                        Shop Now
                    </button>
                    {miniImage && (
                        <div className="sydney-highlight-mini-wrapper">
                            <img src={formatImageUrl(miniImage)} alt="" className="sydney-highlight-mini-img" />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SydneyHighlight;
